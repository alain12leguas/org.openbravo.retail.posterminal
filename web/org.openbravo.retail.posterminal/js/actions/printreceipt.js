/*
 ************************************************************************************
 * Copyright (C) 2019-2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global OB */

(function() {
  OB.MobileApp.actionsRegistry.register(
    new OB.Actions.ViewMethodAction({
      window: 'retail.pointofsale',
      name: 'printReceipt',
      properties: {
        i18nContent: 'OBPOS_LblPrintReceipt'
      },
      isActive: function() {
        return OB.MobileApp.model.hasPermission('OBPOS_print.receipt', true);
      }
    })
  );
})();
