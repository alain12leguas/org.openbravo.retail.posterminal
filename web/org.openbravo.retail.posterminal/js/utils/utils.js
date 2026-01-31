/*
 ************************************************************************************
 * Copyright (C) 2018-2019 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global OB*/

OB.UI.SearchServicesFilter.prototype.filterExtensions.push({
  sqlExtension: function(
    productId,
    productList,
    orderline,
    orderlineList,
    where,
    filters,
    extraParams
  ) {
    var newWhere, result;

    newWhere =
      where +
      " and product.obrdmIsdeliveryservice = '" +
      Boolean(extraParams && extraParams.isDeliveryService) +
      "'";
    result = {
      where: newWhere,
      filters: filters
    };

    return result;
  },
  hqlExtension: function(
    productId,
    productList,
    orderline,
    orderlineList,
    filters,
    extraParams
  ) {
    filters.push({
      columns: ['obrdmIsdeliveryservice'],
      operator: 'equals',
      value: Boolean(extraParams && extraParams.isDeliveryService),
      boolean: true
    });
    return filters;
  }
});

OB.UTIL.HookManager.registerHook(
  'OBPOS_ServicePriceRules_PreSetPriceToLine',
  function(args, callback) {
    if (
      OB.MobileApp.model.get('deliveryPaymentMode') === 'PD' &&
      args.line.get('product').get('obrdmIsdeliveryservice')
    ) {
      var newAmountToPay =
          args.priceChanged || !args.line.has('baseAmountToPayInDeliver')
            ? OB.DEC.mul(args.newprice, args.line.get('qty'))
            : OB.DEC.mul(
                args.line.get('product').get('listPrice'),
                args.line.get('qty')
              ),
        baseAmountToPay = args.line.get('baseAmountToPayInDeliver');
      if (
        OB.UTIL.isNullOrUndefined(baseAmountToPay) ||
        OB.DEC.sub(newAmountToPay, baseAmountToPay) !== 0
      ) {
        args.line.set('obrdmAmttopayindelivery', newAmountToPay);
        args.line.set('baseAmountToPayInDeliver', newAmountToPay);
      }
      args.newprice = 0;
    } else {
      args.line.unset('obrdmAmttopayindelivery');
      args.line.unset('baseAmountToPayInDeliver');
    }
    OB.UTIL.HookManager.callbackExecutor(args, callback);
  }
);

/* 
  OB.UTIL.addProdCharToProduct this method will add product characterictics 
  from characteristicIdDescription from Product model if OBPOS_OmitProdCharacValueModel is enabbled
  otherwise it will look for carac valeus from the prodcaracvalues model as standard does
*/

OB.UTIL.addProdCharToProduct = async function(
  productWithChars,
  addProdCharCallback
) {
  const criteria = new OB.App.Class.Criteria()
    .criterion('product', productWithChars.get('id'))
    .build();
  try {
    if (
      OB.MobileApp.model.hasPermission('OBPOS_OmitProdCharacValueModel', true)
    ) {
      const productCharacteristics = [];
      const productChIdDescValues = productWithChars.get(
        'characteristicIdDescription'
      );

      if (productChIdDescValues) {
        const characteristicsValues = productChIdDescValues.split(',');

        characteristicsValues.forEach(characteristic => {
          const keyValue = characteristic.split(':');
          const productCharacteristic = {};
          productCharacteristic.id = characteristic
            .replace(':', '')
            .replace(/\s/g, '');
          productCharacteristic.product = productWithChars.get('id');
          productCharacteristic.characteristic = keyValue[0].trim();
          productCharacteristic.characteristicValue = keyValue[1].trim();

          productCharacteristics.push(productCharacteristic);
        });

        productWithChars.set('productCharacteristics', productCharacteristics);
      }
    } else {
      const productCharacteristics = await OB.App.MasterdataModels.ProductCharacteristicValue.find(
        criteria
      );
      productWithChars.set('productCharacteristics', productCharacteristics);
    }
    addProdCharCallback();
  } catch (error) {
    OB.UTIL.showError(error);
  }
};
