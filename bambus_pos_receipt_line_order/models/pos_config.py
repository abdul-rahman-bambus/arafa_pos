from odoo import fields, models


class PosConfig(models.Model):
    _inherit = "pos.config"

    bambus_print_thermal_logo = fields.Boolean(string="Print logo on thermal receipts and reports")
