/*
 ************************************************************************************
 * Copyright (C) 2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global OB */

(function() {
  OB.MobileApp.actionsRegistry.register(
    new OB.Actions.CommandAction({
      window: 'retail.pointofsale',
      name: 'applyspecialtax',
      permission: 'OBPOS_EnableSpecialTax',
      properties: {
        i18nContent: 'OBPOS_ApplySpecialTax'
      },
      isActive: function(view) {
        var isEditable = view.state.readCommandState({
          name: 'receipt.isEditable'
        });
        var selectedReceiptLines = view.state.readCommandState({
          name: 'selectedReceiptLines'
        });
        return (
          isEditable &&
          selectedReceiptLines &&
          selectedReceiptLines.length > 0 &&
          !selectedReceiptLines.some(line => line.get('qty') < 0)
        );
      },
      command: function(view) {
        if (this.isActive(view)) {
          OB.UTIL.Approval.requestApproval(
            view.model,
            'OBPOS_approval.specialtax',
            function(approved, supervisor, approvalType) {
              if (approved) {
                view.doShowPopup({
                  popup: 'modalspecialtaxselector',
                  args: {
                    target: 'order',
                    lines: view.state.readCommandState({
                      name: 'selectedReceiptLines'
                    })
                  }
                });
              }
            }
          );
        }
      }
    })
  );
})();
