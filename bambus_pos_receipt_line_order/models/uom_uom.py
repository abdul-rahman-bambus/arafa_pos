from odoo import fields, models


class UomUom(models.Model):
    _inherit = "uom.uom"

    bambus_is_kg = fields.Boolean(compute="_compute_bambus_is_kg")

    def _compute_bambus_is_kg(self):
        kg = self.env.ref("uom.product_uom_kgm")
        for unit in self:
            unit.bambus_is_kg = unit == kg

    def _load_pos_data_fields(self, config):
        return [*super()._load_pos_data_fields(config), "bambus_is_kg"]
