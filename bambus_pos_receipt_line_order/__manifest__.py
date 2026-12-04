{
    "name": "Bambus POS Receipt Line Order",
    "version": "20.0.4.3.2",
    "summary": "POS receipt",
    "category": "Sales/Point of Sale",
    "depends": ["point_of_sale"],
    "data": ["views/pos_order_receipt.xml", "views/res_config_settings_views.xml"],
    "assets": {
        "point_of_sale._assets_pos": [
            "bambus_pos_receipt_line_order/static/src/receipt_quantities.js",
            "bambus_pos_receipt_line_order/static/src/daily_sales.js",
            "bambus_pos_receipt_line_order/static/src/daily_sales.xml",
        ],
    },
    "license": "LGPL-3",
    "installable": True,
}
