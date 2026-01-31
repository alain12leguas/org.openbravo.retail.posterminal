/*
 ************************************************************************************
 * Copyright (C) 2018-2025 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

OB.UTIL.HookManager.registerHook('OBPOS_PrePaymentHook', function(
  args,
  callbacks
) {
  if (OB.MobileApp.model.hasPermission('OBRDM_EnableDeliveryModes', true)) {
    var receipt = args.context.get('order'),
      hasErrorLines = false;
    if (receipt.get('isQuotation') !== true) {
      receipt.get('lines').forEach(function(line) {
        if (
          (!line.get('obrdmDeliveryMode') ||
            line.get('obrdmDeliveryMode') === 'PickAndCarry') &&
          !line.get('obposCanbedelivered') &&
          line.get('deliveredQuantity') !== line.get('qty')
        ) {
          hasErrorLines = true;
          args.cancellation = true;
        }
      });
    }
    if (hasErrorLines) {
      OB.UTIL.showConfirmation.display(
        OB.I18N.getLabel('OBMOBC_Error'),
        OB.I18N.getLabel('OBRDM_PickAndCarryError')
      );
    }
  }
  OB.UTIL.HookManager.callbackExecutor(args, callbacks);
});

OB.UTIL.HookManager.registerHook('OBPOS_PrePaymentHook', async function(
  args,
  callbacks
) {
  if (args.cancellation) {
    OB.UTIL.HookManager.callbackExecutor(args, callbacks);
    return;
  }

  var receipt = args.context.get('order');
  var bp = receipt.get('externalBusinessPartner')
    ? new OB.App.Class.ExternalBusinessPartner(
        receipt.get('externalBusinessPartner')
      )
    : receipt.get('bp');
  var isEmployee = !!bp.get('employee');
  var employeeDiscountThreshold = OB.MobileApp.model.get('terminal')
    .employeeDiscountThreshold;

  if (isEmployee && employeeDiscountThreshold) {
    var totalNetListPrice = OB.DEC.Zero;
    var netAmount = receipt.get('net');
    let totalExcludeNetAmount = OB.DEC.Zero;
    for (const line of receipt.get('lines').models) {
      var grossListPrice = line.get('grossListPrice');
      const key = line.get('tax');
      const taxRate = OB.DEC.add(
        1,
        OB.DEC.div(line.get('taxLines')[key].rate, 100)
      );
      var qty = line.get('qty');
      var netListPrice = OB.DEC.mul(OB.DEC.div(grossListPrice, taxRate), qty);
      totalNetListPrice = OB.DEC.add(totalNetListPrice, netListPrice);
      const promotions = line.get('promotions');
      for (const promotion of promotions) {
        const promotionRecord = await OB.App.MasterdataModels.Discount.withId(
          promotion.ruleId
        );

        if (promotionRecord.obposExclEmplDiscount) {
          const promotionValue = promotion.actualAmt;
          const valueExcludeNetAmount = OB.DEC.mul(
            OB.DEC.div(promotionValue, taxRate),
            qty
          );
          totalExcludeNetAmount = OB.DEC.add(
            totalExcludeNetAmount,
            valueExcludeNetAmount
          );
        }
      }
    }
    netAmount = OB.DEC.add(netAmount, totalExcludeNetAmount);
    var percentageTicket = OB.DEC.mul(
      OB.DEC.div(OB.DEC.sub(totalNetListPrice, netAmount), totalNetListPrice),
      100
    );

    if (percentageTicket > employeeDiscountThreshold) {
      OB.UTIL.showConfirmation.display(
        OB.I18N.getLabel('OBMOBC_Error'),
        OB.I18N.getLabel('OBPOS_EmployeeThreshold', [
          OB.DEC.sub(percentageTicket, employeeDiscountThreshold),
          employeeDiscountThreshold
        ]),
        [
          {
            label: OB.I18N.getLabel('OBPOS_LblOk'),
            action: function() {
              args.cancellation = true;
              OB.UTIL.HookManager.callbackExecutor(args, callbacks);
            }
          }
        ],
        {
          autoDismiss: false,
          hideCloseButton: true
        }
      );
      return;
    }
  }

  OB.UTIL.HookManager.callbackExecutor(args, callbacks);
});
