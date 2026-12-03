import { patch } from "@web/core/utils/patch";
import { formatFloat } from "@web/core/utils/numbers";
import { GeneratePrinterData } from "@point_of_sale/app/utils/printer/generate_printer_data";

patch(GeneratePrinterData.prototype, {
    generateReceiptData() {
        const data = super.generateReceiptData(...arguments);
        const discountProductId = this.config.discount_product_id?.id;
        const serviceProductId = this.order.preset_id?.service_fee_product_id?.id;
        const quantities = new Map();
        for (const line of this.order.lines) {
            const product = line.product_id;
            const unit = product?.uom_id;
            if (!unit || line.combo_parent_id || product.id === discountProductId || product.id === serviceProductId) {
                continue;
            }
            quantities.set(unit, (quantities.get(unit) || 0) + line.qty);
        }
        const productUnit = this.models["decimal.precision"].find(
            (precision) => precision.name === "Product Unit"
        );
        data.extra_data.bambus_quantities = Array.from(quantities, ([unit, quantity]) => ({
            quantity: formatFloat(productUnit.round(quantity), { digits: [69, productUnit.digits] }),
            unit: unit.name,
        }));
        return data;
    },
});
