from odoo import fields, models


class ResConfigSettings(models.TransientModel):
    _inherit = "res.config.settings"

    pos_bambus_print_thermal_logo = fields.Boolean(
        related="pos_config_id.bambus_print_thermal_logo", readonly=False
    )
