from collections import defaultdict

from odoo import models
from odoo.tools import float_round, formatLang


class PosOrder(models.Model):
    _inherit = "pos.order"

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
        data["extra_data"]["bambus_quantities"] = [
            {
                "quantity": formatLang(
                    self.env, float_round(quantity, precision_digits=digits), digits=digits
                ),
                "unit": unit.name,
            }
            for unit, quantity in quantities.items()
        ]
        return data
