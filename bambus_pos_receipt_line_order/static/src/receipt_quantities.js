import { patch } from "@web/core/utils/patch";
import { formatFloat, roundDecimals } from "@web/core/utils/numbers";
import { GeneratePrinterData } from "@point_of_sale/app/utils/printer/generate_printer_data";

patch(GeneratePrinterData.prototype, {
    generateLineData() {
        const lines = super.generateLineData(...arguments);
        const kgLineIds = new Set(
            this.order.lines
                .filter((line) => line.product_id.uom_id?.bambus_is_kg)
                .map((line) => line.id)
        );
        for (const line of lines) {
            if (kgLineIds.has(line.id)) {
                const quantity = roundDecimals(line.qty, 3);
                const formatted = formatFloat(quantity, { digits: [69, 3] });
                line.bambus_qty = quantity ? formatted.replace(/^(-?)0(?=\D)/, "$1") : formatted;
            }
        }
        return lines;
    },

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
        data.extra_data.bambus_quantities = Array.from(quantities, ([unit, quantity]) => {
            const rounded = unit.bambus_is_kg ? roundDecimals(quantity, 3) : productUnit.round(quantity);
            const digits = unit.bambus_is_kg ? 3 : Number.isInteger(rounded) ? 0 : productUnit.digits;
            return { quantity: formatFloat(rounded, { digits: [69, digits] }), unit: unit.name };
        });
        return data;
    },
});
