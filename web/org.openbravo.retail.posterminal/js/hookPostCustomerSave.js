/*
 ************************************************************************************
 * Copyright (C) 2020 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/* global */

(function() {
  OB.UTIL.HookManager.registerHook('OBPOS_PostCustomerSave', function(
    args,
    callbacks
  ) {
    if (
      OB.MobileApp.model.get('terminal').terminalType.autoassigncustomer &&
      !args.customer.get('norsmaCheckUpdateCustomerEmailAddress')
    ) {
      var isRemoteForCustomer = OB.MobileApp.model.hasPermission(
        'OBPOS_remote.customer',
        true
      );
      var me = this;
      var counter = 0;
      var customer = args.customer;
      var orderBP = OB.POS.terminal.$.containerWindow
        .getRoot()
        .model.get('order')
        .get('bp');
      var criteria = {};

      criteria.remoteFilters = [
        {
          columns: ['id'],
          operator: 'equals',
          value: customer.get('id'),
          isId: true
        }
      ];

      if (customer.get('id') === orderBP.get('id')) {
        if (customer.get('locId') !== orderBP.get('locId')) {
          customer.set('locId', orderBP.get('locId'));
          customer.set('locName', orderBP.get('locName'));
          customer.set('postalCode', orderBP.get('postalCode'));
          customer.set('cityName', orderBP.get('cityName'));
          customer.set('countryName', orderBP.get('countryName'));
          customer.set('locationModel', orderBP.get('locationModel'));
        }
        if (customer.get('shipLocId') !== orderBP.get('shipLocId')) {
          customer.set('shipLocId', orderBP.get('shipLocId'));
          customer.set('shipLocName', orderBP.get('shipLocName'));
          customer.set('shipPostalCode', orderBP.get('shipPostalCode'));
          customer.set('shipCityName', orderBP.get('shipCityName'));
          customer.set('shipCountryName', orderBP.get('shipCountryName'));
        }
      }

      if (
        OB.UTIL.isNullOrUndefined(customer.get('locId')) &&
        !OB.UTIL.isNullOrUndefined(customer.get('locationModel'))
      ) {
        customer.set('locId', customer.get('locationModel').get('id'));
      }

      if (isRemoteForCustomer) {
        var customerSaveIntervalInMilliSecs;
        if (OB.MobileApp.model.get('permissions')) {
          customerSaveIntervalInMilliSecs = OB.MobileApp.model.get(
            'permissions'
          ).OBPOS_CustomerSaveSyncInterval;
        }
        if (!customerSaveIntervalInMilliSecs) {
          // default value for OBPOS_CustomerSaveSyncInterval
          customerSaveIntervalInMilliSecs = 300;
        }

        const doBpChange = () => {
          counter++;
          //30 * 300 = 9000 miliseconds what is acceptable
          if (counter > 30) {
            OB.UTIL.showError(OB.I18N.getLabel('OBPOS_NotPossibleChangeBP'));
            return;
          } else {
            OB.Dal.find(OB.Model.BusinessPartner, criteria, function(bps) {
              const bpRefresh = bps.at(0);
              if (bpRefresh) {
                OB.POS.terminal.$.containerWindow
                  .getRoot()
                  .changeBusinessPartner(me, {
                    businessPartner: OB.UTIL.clone(customer),
                    target: 'order'
                  });
              } else {
                setTimeout(() => {
                  doBpChange();
                }, customerSaveIntervalInMilliSecs);
              }
            });
          }
        };
        setTimeout(() => {
          doBpChange();
        }, customerSaveIntervalInMilliSecs);
      } else {
        OB.POS.terminal.$.containerWindow
          .getRoot()
          .changeBusinessPartner(this, {
            businessPartner: OB.UTIL.clone(customer),
            target: 'order'
          });
      }
    }
    OB.UTIL.HookManager.callbackExecutor(args, callbacks);
  });
})();
