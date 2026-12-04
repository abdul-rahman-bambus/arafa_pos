import re
from collections import defaultdict

from odoo import models
from odoo.tools import float_round, formatLang


class PosOrder(models.Model):
    _inherit = "pos.order"

    def _order_receipt_generate_line_data(self):
        lines = super()._order_receipt_generate_line_data()
        kg = self.env.ref("uom.product_uom_kgm")
        kg_line_ids = {line.id for line in self.lines if line.product_id.uom_id == kg}
        for line in lines:
            if line["id"] in kg_line_ids:
                quantity = float_round(line["qty"], precision_digits=3)
                formatted = formatLang(self.env, quantity, digits=3)
                line["bambus_qty"] = re.sub(r"^(-?)0(?=\D)", r"\1", formatted) if quantity else formatted
        return lines

    def order_receipt_generate_data(self, basic_receipt=False):
        data = super().order_receipt_generate_data(basic_receipt=basic_receipt)
        discount_product = getattr(self.config_id, "discount_product_id", False)
        service_product = getattr(self.preset_id, "service_fee_product_id", False)
        quantities = defaultdict(float)
        for line in self.lines:
            if line.combo_parent_id or line.product_id in (discount_product, service_product):
                continue
            quantities[line.product_id.uom_id] += line.qty

        digits = self.env["decimal.precision"].precision_get("Product Unit")
        totals = []
        for unit, quantity in quantities.items():
            precision = 3 if unit.bambus_is_kg else digits
            rounded = float_round(quantity, precision_digits=precision)
            if not unit.bambus_is_kg and rounded.is_integer():
                precision = 0
            totals.append({"quantity": formatLang(self.env, rounded, digits=precision), "unit": unit.name})
        data["extra_data"]["bambus_quantities"] = totals
        return data
