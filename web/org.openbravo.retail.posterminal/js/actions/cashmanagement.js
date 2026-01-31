/*
 ************************************************************************************
 * Copyright (C) 2020 Openbravo S.L.U.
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
      name: 'cashmanagement',
      permission: 'OBPOS_retail.cashmanagement',
      properties: {
        i18nContent: 'OBPOS_LblCashManagement'
      },
      command: function(view) {
        OB.MobileApp.model.navigate('retail.cashmanagement');
      }
    })
  );
})();
