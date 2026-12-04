import { PosTicketPrinterPlugin } from "@point_of_sale/app/plugins/pos_ticket_printer_plugin";
import { formatDateTime } from "@web/core/l10n/dates";
import { formatFloat } from "@web/core/utils/numbers";
import { patch } from "@web/core/utils/patch";

const { DateTime } = luxon;

function groupProducts(categories) {
    const products = new Map();
    for (const category of categories) {
        for (const line of category.products) {
            if (!products.has(line.product_id)) {
                products.set(line.product_id, {
                    id: line.product_id,
                    name: line.product_name,
                    uom: line.uom,
                    quantity: 0,
                    amount: 0,
                });
            }
            const product = products.get(line.product_id);
            product.quantity += line.quantity;
            product.amount += line.base_amount;
        }
    }
    return [...products.values()].sort((first, second) => first.name.localeCompare(second.name));
}

patch(PosTicketPrinterPlugin.prototype, {
    async printBambusDailySales() {
        const session = this.session;
        const report = await this.data.call(
            "report.point_of_sale.report_saledetails",
            "get_sale_details",
            [false, false, false, [session.id]]
        );
        const models = this.data.models;
        const generator = this.getGenerator({ models });
        const kg = models["uom.uom"].find((unit) => unit.bambus_is_kg)?.name || "kg";
        const unitDigits = models["decimal.precision"].find(
            (precision) => precision.name === "Product Unit"
        ).digits;
        const sales = groupProducts(report.products);
        const refunds = groupProducts(report.refund_products);
        const subtotal = [...sales, ...refunds].reduce((total, product) => total + product.amount, 0);
        const formatRows = (products) =>
            products.map((product) => {
                const byWeight = product.uom === kg;
                const quantity = formatFloat(product.quantity, {
                    digits: [69, byWeight ? 3 : unitDigits],
                    trailingZeros: byWeight,
                });
                return {
                    id: product.id,
                    name: product.name,
                    quantity: product.uom ? `${quantity} ${product.uom}` : quantity,
                    amount: generator.formatCurrency(product.amount),
                };
            });
        const iframe = await this.generateIframe("bambus_pos_receipt_line_order.DailySalesReceipt", {
            company: generator.company.name,
            logo: this.config.bambus_print_thermal_logo && this.config.receiptLogoUrl,
            session: session.name && session.name !== "/" ? session.name : `#${session.id}`,
            opened: session.start_at && formatDateTime(session.start_at),
            asOf: formatDateTime(session.stop_at || DateTime.now()),
            orderCount: report.nbr_orders,
            sales: formatRows(sales),
            refunds: formatRows(refunds),
            subtotal: generator.formatCurrency(subtotal),
            grandTotal: generator.formatCurrency(report.currency.total_paid),
        });
        return await this.printWithFallback({ iframe });
    },
});
