/*
 ************************************************************************************
 * Copyright (C) 2012-2024 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global OB, _, Backbone, Promise */

(function() {
  OB.UTIL = window.OB.UTIL || {};

  function findAndSave(cashuptaxes, i, finishCallback, tx) {
    if (i < cashuptaxes.length) {
      OB.Dal.findInTransaction(
        tx,
        OB.Model.TaxCashUp,
        {
          cashup_id: cashuptaxes[i].cashupID,
          name: cashuptaxes[i].taxName,
          orderType: cashuptaxes[i].taxOrderType
        },
        function(tax) {
          if (tax.length === 0) {
            OB.Dal.saveInTransaction(
              tx,
              new OB.Model.TaxCashUp({
                name: cashuptaxes[i].taxName,
                amount: cashuptaxes[i].taxAmount,
                baseAmount: cashuptaxes[i].taxBaseAmount,
                tax_id: cashuptaxes[i].taxId,
                orderType: cashuptaxes[i].taxOrderType,
                cashup_id: cashuptaxes[i].cashupID
              }),
              function() {
                findAndSave(cashuptaxes, i + 1, finishCallback, tx);
              },
              null
            );
          } else {
            tax
              .at(0)
              .set(
                'amount',
                OB.DEC.add(tax.at(0).get('amount'), cashuptaxes[i].taxAmount)
              );
            tax
              .at(0)
              .set(
                'baseAmount',
                OB.DEC.add(
                  tax.at(0).get('baseAmount') || OB.DEC.Zero,
                  cashuptaxes[i].taxBaseAmount
                )
              );
            if (OB.UTIL.isNullOrUndefined(tax.at(0).get('tax_id'))) {
              tax.at(0).set('tax_id', cashuptaxes[i].taxId);
            }
            if (
              tax.at(0).get('amount') >= -0.02 &&
              tax.at(0).get('amount') <= 0.02
            ) {
              tax
                .at(0)
                .set(
                  'baseAmount',
                  OB.DEC.sub(
                    tax.at(0).get('baseAmount'),
                    Math.abs(tax.at(0).get('amount'))
                  )
                );
              tax.at(0).set('amount', OB.DEC.Zero);
            }
            OB.Dal.saveInTransaction(
              tx,
              tax.at(0),
              function() {
                findAndSave(cashuptaxes, i + 1, finishCallback, tx);
              },
              null
            );
          }
        }
      );
    } else {
      if (finishCallback) {
        finishCallback();
      }
    }
  }

  function updateCashUpInfo(cashUp, receipt, j, callback, tx) {
    var cashuptaxes,
      order,
      orderType,
      gross,
      i,
      taxOrderType,
      taxAmount,
      taxBaseAmount,
      auxPay,
      amount,
      precision,
      netSales = OB.DEC.Zero,
      grossSales = OB.DEC.Zero,
      netPrepayments = OB.DEC.Zero,
      grossPrepayments = OB.DEC.Zero,
      netCreditPrepayments = OB.DEC.Zero,
      grossCreditPrepayments = OB.DEC.Zero,
      netReturns = OB.DEC.Zero,
      grossReturns = OB.DEC.Zero,
      taxSales = OB.DEC.Zero,
      taxReturns = OB.DEC.Zero,
      taxPrepayments = OB.DEC.Zero,
      taxCreditPrepayments = OB.DEC.Zero,
      ctaxSales,
      maxtaxSales = OB.DEC.Zero,
      ctaxReturns,
      maxtaxReturns = OB.DEC.Zero,
      ctaxPrepayments,
      ctaxCreditPrepayments,
      maxtaxPrepayments = OB.DEC.Zero,
      maxtaxCreditPrepayments = OB.DEC.Zero,
      prepaymentsAmount = OB.DEC.Zero,
      undeliveredGrossAmount = OB.DEC.Zero,
      undeliveredGrossCreditAmount = OB.DEC.Zero;
    cashUp
      .at(0)
      .set(
        'transitionsToOnline',
        OB.UTIL.localStorage.getItem('transitionsToOnline')
      );
    cashUp
      .at(0)
      .set('logclientErrors', OB.UTIL.localStorage.getItem('logclientErrors'));
    if (
      !OB.UTIL.isNullOrUndefined(
        OB.UTIL.localStorage.getItem('totalLatencyTime')
      )
    ) {
      cashUp
        .at(0)
        .set(
          'averageLatency',
          parseInt(OB.UTIL.localStorage.getItem('totalLatencyTime'), 10) /
            parseInt(OB.UTIL.localStorage.getItem('totalLatencyMeasures'), 10)
        );
    }
    if (
      !OB.UTIL.isNullOrUndefined(
        OB.UTIL.localStorage.getItem('totalUploadBandwidth')
      )
    ) {
      cashUp
        .at(0)
        .set(
          'averageUploadBandwidth',
          parseInt(OB.UTIL.localStorage.getItem('totalUploadBandwidth'), 10) /
            parseInt(OB.UTIL.localStorage.getItem('totalUploadMeasures'), 10)
        );
    }
    if (
      !OB.UTIL.isNullOrUndefined(
        OB.UTIL.localStorage.getItem('totalDownloadBandwidth')
      )
    ) {
      cashUp
        .at(0)
        .set(
          'averageDownloadBandwidth',
          parseInt(OB.UTIL.localStorage.getItem('totalDownloadBandwidth'), 10) /
            parseInt(OB.UTIL.localStorage.getItem('totalDownloadMeasures'), 10)
        );
    }

    if (j < receipt.length && !receipt[j].has('obposIsDeleted')) {
      order = receipt[j];
      let hasPrepayments = false;
      const hasCreditPrepayments = order.get('lines').models.some(line => {
        if (
          (line.get('obrdmDeliveryMode') &&
            line.get('obrdmDeliveryMode') !== 'PickAndCarry') ||
          order.has('norcusPaiddeposit')
        ) {
          if (line.get('qty') < 0) return true;
          hasPrepayments = true;
        }
        return false;
      });
      if (hasPrepayments || hasCreditPrepayments) {
        const deliveredGrossAmount = OB.UTIL.getDeliveryGrossAmount(order);
        undeliveredGrossAmount = OB.UTIL.getUndeliveryGrossAmount(order);
        undeliveredGrossCreditAmount = OB.UTIL.getUndeliveryGrossCreditAmount(
          order
        );
        if (order.has('depositInvoice') && !order.get('isPaid')) {
          prepaymentsAmount = order.get('depositInvoice').get('payment');
        } else {
          prepaymentsAmount =
            order.has('deposits') && order.get('deposits').length > 0
              ? order
                  .get('deposits')
                  .reduce(
                    (sum, deposit) =>
                      OB.DEC.add(sum, deposit.depositGrossAmount),
                    0
                  )
              : OB.DEC.sub(
                  order.get('obposPrepaymentamt'),
                  deliveredGrossAmount
                );
        }
      }
      orderType = order.get('orderType');
      if (cashUp.length !== 0) {
        if (
          !(order.has('isQuotation') && order.get('isQuotation')) &&
          (!order.get('isPaid') ||
            ((order.get('isPaid') && hasPrepayments) ||
              hasCreditPrepayments)) &&
          ((OB.MobileApp.model.get('terminal').countLayawayAsSales &&
            !(order.get('isLayaway') && !order.get('voidLayaway'))) ||
            (!OB.MobileApp.model.get('terminal').countLayawayAsSales &&
              !order.get('cancelLayaway') &&
              (order.get('payOnCredit') || order.get('completeTicket'))))
        ) {
          _.each(order.get('lines').models, function(line) {
            if (order.get('priceIncludesTax')) {
              gross = line.get('lineGrossAmount');
            } else {
              gross = line.get('discountedGross');
            }
            if (order.get('doCancelAndReplace')) {
              if (!line.get('replacedorderline')) {
                netSales = OB.DEC.add(netSales, line.get('net'));
                grossSales = OB.DEC.add(grossSales, gross);
              }
            } else if (order.get('cancelLayaway') && !hasCreditPrepayments) {
              // Cancel Layaway
              netSales = OB.DEC.add(netSales, line.get('net'));
              grossSales = OB.DEC.add(grossSales, gross);
            } else if (order.get('voidLayaway') && !hasCreditPrepayments) {
              // Void Layaway
              netSales = OB.DEC.add(netSales, -line.get('net'));
              grossSales = OB.DEC.add(grossSales, -gross);
            } else if (
              (line.get('qty') > 0 &&
                line.get('deliveredQuantity') !== line.get('qty')) ||
              (order.get('norcusPaiddeposit') &&
                order.get('obposPrepaymentamt') >=
                  order.get('norcusPaiddeposit'))
            ) {
              if (
                line.get('obrdmDeliveryMode') &&
                line.get('obrdmDeliveryMode') !== 'PickAndCarry'
              ) {
                if (!order.get('isPaid')) {
                  const {
                    lineNetPrepayments,
                    lineGrossPrepayments
                  } = OB.UTIL.calculatePrepayments(
                    line,
                    undeliveredGrossAmount,
                    prepaymentsAmount,
                    order.get('taxes')
                  );
                  netPrepayments = OB.DEC.add(
                    netPrepayments,
                    lineNetPrepayments
                  );
                  grossPrepayments = OB.DEC.add(
                    grossPrepayments,
                    lineGrossPrepayments
                  );
                }
              } else {
                // Sales order: Positive line
                netSales = OB.DEC.add(netSales, line.get('net'));
                grossSales = OB.DEC.add(grossSales, gross);
              }
            } else if (line.get('qty') < 0) {
              if (
                (line.get('obrdmDeliveryMode') &&
                  line.get('obrdmDeliveryMode') !== 'PickAndCarry') ||
                order.has('norcusPaiddeposit')
              ) {
                const {
                  lineNetPrepayments,
                  lineGrossPrepayments
                } = OB.UTIL.calculatePrepayments(
                  line,
                  Math.abs(undeliveredGrossCreditAmount),
                  prepaymentsAmount,
                  order.get('taxes')
                );
                netCreditPrepayments = OB.DEC.add(
                  netCreditPrepayments,
                  Math.abs(lineNetPrepayments)
                );
                grossCreditPrepayments = OB.DEC.add(
                  grossCreditPrepayments,
                  Math.abs(lineGrossPrepayments)
                );
              } else {
                // Return from customer or Sales with return: Negative line
                netReturns = OB.DEC.add(netReturns, -line.get('net'));
                grossReturns = OB.DEC.add(grossReturns, -gross);
              }
            }
          });
        }
        cashUp
          .at(0)
          .set('netSales', OB.DEC.add(cashUp.at(0).get('netSales'), netSales));
        cashUp
          .at(0)
          .set(
            'grossSales',
            OB.DEC.add(cashUp.at(0).get('grossSales'), grossSales)
          );
        cashUp
          .at(0)
          .set(
            'netPrepayments',
            OB.DEC.add(cashUp.at(0).get('netPrepayments'), netPrepayments)
          );
        cashUp
          .at(0)
          .set(
            'grossPrepayments',
            OB.DEC.add(cashUp.at(0).get('grossPrepayments'), grossPrepayments)
          );
        cashUp
          .at(0)
          .set(
            'netCreditPrepayments',
            OB.DEC.add(
              !OB.UTIL.isNullOrUndefined(
                cashUp.at(0).get('netCreditPrepayments')
              )
                ? cashUp.at(0).get('netCreditPrepayments')
                : OB.DEC.Zero,
              netCreditPrepayments
            )
          );
        cashUp
          .at(0)
          .set(
            'grossCreditPrepayments',
            OB.DEC.add(
              !OB.UTIL.isNullOrUndefined(
                cashUp.at(0).get('grossCreditPrepayments')
              )
                ? cashUp.at(0).get('grossCreditPrepayments')
                : OB.DEC.Zero,
              grossCreditPrepayments
            )
          );
        cashUp
          .at(0)
          .set(
            'netReturns',
            OB.DEC.add(cashUp.at(0).get('netReturns'), netReturns)
          );
        cashUp
          .at(0)
          .set(
            'grossReturns',
            OB.DEC.add(cashUp.at(0).get('grossReturns'), grossReturns)
          );
        cashUp
          .at(0)
          .set(
            'totalRetailTransactions',
            OB.DEC.sub(
              cashUp.at(0).get('grossSales'),
              cashUp.at(0).get('grossReturns')
            )
          );
        cashUp
          .at(0)
          .set(
            'totalPrepayments',
            OB.DEC.sub(
              cashUp.at(0).get('grossPrepayments'),
              cashUp.at(0).get('grossCreditPrepayments')
            )
          );
        OB.Dal.saveInTransaction(tx, cashUp.at(0), null, null);

        // group and sum the taxes
        cashuptaxes = [];
        order.get('lines').each(function(line, taxIndex) {
          var taxLines;
          taxLines = line.get('taxLines');
          if (line.get('qty') < 0 && order.get('norcusPaiddeposit')) {
            taxOrderType = '3';
          } else if (
            orderType === 1 ||
            (line.get('qty') < 0 &&
              !order.get('cancelLayaway') &&
              !order.get('voidLayaway'))
          ) {
            taxOrderType = '1';
          } else if (orderType === 3) {
            taxOrderType = '3';
          } else if (
            line.get('obrdmDeliveryMode') &&
            line.get('obrdmDeliveryMode') !== 'PickAndCarry'
          ) {
            if (!order.get('isPaid')) {
              taxOrderType = '2';
            }
          } else {
            taxOrderType = '0';
          }
          _.each(taxLines, function(taxLine) {
            if (!(order.has('isQuotation') && order.get('isQuotation'))) {
              if (
                order.get('cancelLayaway') ||
                (line.get('qty') > 0 && !order.get('isLayaway'))
              ) {
                if (
                  line.get('qty') > 0 &&
                  line.get('obrdmDeliveryMode') &&
                  line.get('obrdmDeliveryMode') !== 'PickAndCarry'
                ) {
                  if (!order.get('isPaid')) {
                    const {
                      lineNetPrepayments,
                      lineGrossPrepayments
                    } = OB.UTIL.calculatePrepayments(
                      line,
                      undeliveredGrossAmount,
                      prepaymentsAmount,
                      order.get('taxes')
                    );
                    taxAmount = OB.DEC.sub(
                      lineGrossPrepayments,
                      lineNetPrepayments
                    );
                    taxBaseAmount = lineNetPrepayments;
                  }
                } else {
                  taxAmount = taxLine.amount;
                  taxBaseAmount = taxLine.net;
                }
              } else if (
                line.get('qty') < 0 &&
                ((line.get('obrdmDeliveryMode') &&
                  line.get('obrdmDeliveryMode') !== 'PickAndCarry') ||
                  order.has('norcusPaiddeposit'))
              ) {
                const {
                  lineNetPrepayments,
                  lineGrossPrepayments
                } = OB.UTIL.calculatePrepayments(
                  line,
                  Math.abs(undeliveredGrossCreditAmount),
                  prepaymentsAmount,
                  order.get('taxes')
                );
                taxAmount = Math.abs(
                  OB.DEC.sub(lineGrossPrepayments, lineNetPrepayments)
                );
                taxBaseAmount = Math.abs(lineNetPrepayments);
              } else if (
                order.get('voidLayaway') ||
                (line.get('qty') < 0 && !order.get('isLayaway'))
              ) {
                taxAmount = -taxLine.amount;
                taxBaseAmount = -taxLine.net;
              }
            }

            if (!OB.UTIL.isNullOrUndefined(taxAmount)) {
              cashuptaxes.push({
                taxId: taxLine.id,
                taxName: taxLine.name,
                taxAmount: taxAmount,
                taxBaseAmount: taxBaseAmount,
                taxOrderType: taxOrderType,
                cashupID: cashUp.at(0).get('id')
              });
            }
          });
        });

        // Calculate adjustment taxes
        _.each(cashuptaxes, function(t) {
          if (t.taxOrderType === '0') {
            // sale
            taxSales = OB.DEC.add(taxSales, t.taxAmount);
            if (t.taxAmount > maxtaxSales) {
              ctaxSales = t;
            }
          } else if (t.taxOrderType === '1') {
            // return
            taxReturns = OB.DEC.add(taxReturns, t.taxAmount);
            if (t.taxAmount > maxtaxReturns) {
              ctaxReturns = t;
            }
          } else if (t.taxOrderType === '2') {
            taxPrepayments = OB.DEC.add(taxPrepayments, t.taxAmount);
            if (t.taxAmount > maxtaxPrepayments) {
              ctaxPrepayments = t;
            }
          } else if (t.taxOrderType === '3') {
            taxCreditPrepayments = OB.DEC.add(
              taxCreditPrepayments,
              t.taxAmount
            );
            if (t.taxAmount > maxtaxCreditPrepayments) {
              ctaxCreditPrepayments = t;
            }
          }
        });
        // Do the adjustment
        if (ctaxSales) {
          ctaxSales.taxAmount = OB.DEC.add(
            ctaxSales.taxAmount,
            OB.DEC.sub(OB.DEC.sub(grossSales, netSales), taxSales)
          );
        }
        if (ctaxReturns) {
          ctaxReturns.taxAmount = OB.DEC.add(
            ctaxReturns.taxAmount,
            OB.DEC.sub(OB.DEC.sub(grossReturns, netReturns), taxReturns)
          );
        }
        if (ctaxPrepayments) {
          ctaxPrepayments.taxAmount = OB.DEC.add(
            ctaxPrepayments.taxAmount,
            OB.DEC.sub(
              OB.DEC.sub(grossPrepayments, netPrepayments),
              taxPrepayments
            )
          );
        }
        if (ctaxCreditPrepayments) {
          ctaxCreditPrepayments.taxAmount = OB.DEC.add(
            ctaxCreditPrepayments.taxAmount,
            OB.DEC.sub(
              OB.DEC.sub(grossCreditPrepayments, netCreditPrepayments),
              taxCreditPrepayments
            )
          );
        }
        OB.Dal.findInTransaction(
          tx,
          OB.Model.PaymentMethodCashUp,
          {
            cashup_id: cashUp.at(0).get('id')
          },
          function(payMthds) {
            //OB.Dal.find success
            //set all payment methods to false
            for (i = 0; i < payMthds.length; i++) {
              if (payMthds.at(i).get('usedInCurrentTrx') !== false) {
                payMthds.at(i).set('usedInCurrentTrx', false);
                OB.Dal.saveInTransaction(tx, payMthds.at(i), null, null);
              }
            }
            _.each(
              order.get('payments').models,
              function(payment) {
                auxPay = payMthds.filter(function(payMthd) {
                  return (
                    payMthd.get('searchKey') === payment.get('kind') &&
                    !payment.get('isPrePayment')
                  );
                })[0];
                if (!auxPay) {
                  //We cannot find this payment in local database, it must be a new payment method, we skip it.
                  return;
                }
                precision =
                  OB.MobileApp.model.paymentnames[auxPay.get('searchKey')]
                    .obposPosprecision;
                amount = _.isNumber(payment.get('amountRounded'))
                  ? payment.get('amountRounded')
                  : payment.get('amount');
                if (
                  amount < 0 ||
                  (payment.has('paymentRounding') &&
                    payment.get('paymentRounding') &&
                    payment.get('isReturnOrder'))
                ) {
                  if (
                    order.has('deposits') &&
                    order.get('deposits').length > 0
                  ) {
                    auxPay.set(
                      'totalCreditPrepayments',
                      OB.DEC.sub(
                        auxPay.get('totalCreditPrepayments'),
                        amount,
                        precision
                      )
                    );
                  } else {
                    auxPay.set(
                      'totalReturns',
                      OB.DEC.sub(auxPay.get('totalReturns'), amount, precision)
                    );
                  }
                } else {
                  let deposit = 0;
                  if (order.has('depositInvoice') && !order.get('isPaid')) {
                    let depositInvoice = order.get('depositInvoice');
                    let depositPayments = depositInvoice
                      .get('payments')
                      .models.filter(
                        paymentDeposit =>
                          auxPay.get('searchKey') === paymentDeposit.get('kind')
                      );
                    if (depositPayments.length > 0) {
                      deposit = depositPayments[0].get('paid');
                    }
                  }
                  if (deposit > 0) {
                    auxPay.set(
                      'totalPrepayments',
                      OB.DEC.add(
                        auxPay.get('totalPrepayments'),
                        deposit,
                        precision
                      )
                    );
                  }
                  auxPay.set(
                    'totalSales',
                    OB.DEC.add(
                      auxPay.get('totalSales'),
                      OB.DEC.sub(amount, deposit, precision),
                      precision
                    )
                  );
                }
                //set used in transaction payment methods to true
                auxPay.set('usedInCurrentTrx', true);
                OB.Dal.saveInTransaction(tx, auxPay, null, null);
              },
              this
            );
            findAndSave(
              cashuptaxes,
              0,
              function() {
                OB.UTIL.composeCashupInfo(
                  cashUp,
                  null,
                  function() {
                    updateCashUpInfo(cashUp, receipt, j + 1, callback, tx);
                  },
                  tx
                );
              },
              tx
            );
          }
        );
      }
    } else if (typeof callback === 'function') {
      if (OB.UTIL.isNullOrUndefined(cashUp.at(0).get('objToSend'))) {
        cashUp.at(0).set('objToSend', JSON.stringify(cashUp.models[0]));
      }
      cashUp.at(0).set('objToSend', JSON.stringify(cashUp.models[0]));
      callback(cashUp);
    }
  }

  OB.UTIL.cashUpReport = function(receipt, callback, tx) {
    if (!Array.isArray(receipt)) {
      receipt = [receipt];
    }

    OB.Dal.findInTransaction(
      tx,
      OB.Model.CashUp,
      {
        isprocessed: 'N'
      },
      function(cashUp) {
        OB.info(
          '[dupCashup] cashUpReport: ' +
            cashUp.length +
            ' local cashups no processed'
        );
        updateCashUpInfo(cashUp, receipt, 0, callback, tx);
      }
    );
  };

  OB.UTIL.deleteCashUps = function(cashUpModels, tx, callback) {
    var ids = [];
    var criteria;
    cashUpModels.each(function(cashup) {
      if (cashup.get('isprocessed') === 'Y') {
        ids.push("'" + cashup.get('id') + "'");
        OB.info(
          '[dupCashup] deleteCashUps: add cashup id for delete: ' +
            cashup.get('id')
        );
      }
    });
    if (ids.length > 0) {
      criteria = {
        whereClause: ' WHERE cashup_id in (' + ids.join() + ')'
      };
      OB.Dal.removeAllInTransaction(
        tx,
        OB.Model.TaxCashUp,
        criteria,
        function() {
          OB.Dal.removeAllInTransaction(
            tx,
            OB.Model.CashManagement,
            criteria,
            function() {
              OB.Dal.removeAllInTransaction(
                tx,
                OB.Model.PaymentMethodCashUp,
                criteria,
                function() {
                  OB.Dal.removeAllInTransaction(
                    tx,
                    OB.Model.CashUp,
                    criteria,
                    function() {
                      if (callback) {
                        callback();
                      }
                    },
                    function(tx, err) {
                      OB.info(
                        '[dupCashup] deleteCashUps: error deleting cashup:' +
                          err
                      );
                      OB.UTIL.showError(err);
                    }
                  );
                },
                function(tx, err) {
                  OB.info(
                    '[dupCashup] deleteCashUps: error deleting PaymentMethodCashUp:' +
                      err
                  );
                  OB.UTIL.showError(err);
                }
              );
            },
            function(tx, err) {
              OB.info(
                '[dupCashup] deleteCashUps: error deleting CashManagement:' +
                  err
              );
              OB.UTIL.showError(err);
            }
          );
        },
        function(tx, err) {
          OB.info('[dupCashup] deleteCashUps: error deleting TaxCashUp:' + err);
          OB.UTIL.showError(err);
        }
      );
    } else if (callback) {
      callback();
    }
  };
  OB.UTIL.createNewCashupFromServer = function(
    cashup,
    callback,
    oldCashupPaymentMethods
  ) {
    OB.info('[dupCashup] createNewCashupFromServer: start');
    OB.UTIL.localStorage.setItem('transitionsToOnline', 0);
    OB.UTIL.resetNetworkInformation();
    OB.UTIL.resetNumberOfLogClientErrors();
    var promises = [];
    OB.Dal.save(
      cashup,
      function() {
        OB.MobileApp.model.get('terminal').cashUpId = cashup.get('id');
        // Create taxes
        _.each(cashup.get('cashTaxInfo'), function(taxCashup) {
          var taxModel = new OB.Model.TaxCashUp();
          taxModel.set(taxCashup);
          promises.push(
            new Promise(function(resolve, reject) {
              OB.Dal.save(
                taxModel,
                function() {
                  resolve();
                },
                function() {
                  OB.error(OB.I18N.getLabel('OBPOS_DalSaveError'));
                  reject();
                },
                true
              );
            })
          );
        });

        // Create Cash Management
        _.each(cashup.get('cashMgmInfo'), function(cashMgm) {
          var cashMgmModel = new OB.Model.CashManagement();
          cashMgmModel.set(cashMgm);
          promises.push(
            new Promise(function(resolve, reject) {
              OB.Dal.save(
                cashMgmModel,
                function() {
                  resolve();
                },
                function() {
                  OB.error(OB.I18N.getLabel('OBPOS_DalSaveError'));
                  reject();
                },
                true
              );
            })
          );
        });

        //current cashup
        if (cashup.get('cashPaymentMethodInfo').length !== 0) {
          var paymentsAlreadyAdded = [];
          _.each(cashup.get('cashPaymentMethodInfo'), function(
            paymentMethodCashUp
          ) {
            var paymentMethodCashUpModel = new OB.Model.PaymentMethodCashUp();
            paymentMethodCashUpModel.set(paymentMethodCashUp);
            var payments = OB.MobileApp.model.get('payments');
            var pAux = payments.filter(function(payMthd) {
              return (
                paymentMethodCashUpModel.get('paymentmethod_id') ===
                payMthd.payment.id
              );
            })[0];
            if (!pAux) {
              OB.info(
                'Payment method not found. This is likely due to the fact that the payment method was disabled.'
              );
              return;
            }
            paymentsAlreadyAdded.push(
              paymentMethodCashUpModel.get('paymentmethod_id')
            );
            if (
              pAux.payment.active === true ||
              (pAux.payment.active === false &&
                paymentMethodCashUpModel.get('totalSales') !== 0 &&
                paymentMethodCashUpModel.get('totalReturns') !== 0 &&
                paymentMethodCashUpModel.get('totalDepostis') !== 0 &&
                paymentMethodCashUpModel.get('totalDrops') !== 0)
            ) {
              promises.push(
                new Promise(function(resolve, reject) {
                  OB.Dal.save(
                    paymentMethodCashUpModel,
                    function() {
                      resolve();
                    },
                    function() {
                      OB.error(OB.I18N.getLabel('OBPOS_DalSaveError'));
                      reject();
                    },
                    true
                  );
                })
              );
            }
          });

          // Process those payment method cashup stored in database and not included in the actual cashup
          if (oldCashupPaymentMethods && oldCashupPaymentMethods.length > 0) {
            _.each(oldCashupPaymentMethods.models, function(
              oldPaymentMethodCashup
            ) {
              if (
                paymentsAlreadyAdded.indexOf(
                  oldPaymentMethodCashup.get('paymentmethod_id')
                ) === -1
              ) {
                promises.push(
                  new Promise(function(resolve, reject) {
                    OB.Dal.save(
                      oldPaymentMethodCashup,
                      function() {
                        resolve();
                      },
                      function() {
                        OB.error(OB.I18N.getLabel('OBPOS_DalSaveError'));
                        reject();
                      },
                      true
                    );
                  })
                );
              }
            });
          }
        } else {
          OB.UTIL.initializePaymentMethodCashup(null, cashup, null, promises);
        }

        Promise.all(promises).then(callback);
      },
      function() {
        OB.MobileApp.model.get('terminal').cashUpId = cashup.get('id');
      },
      true
    );
  };

  OB.UTIL.createNewCashup = async function(callback, lastCashupModel) {
    // Create the cashup empty
    OB.info('[dupCashup] createNewCashup: start');
    OB.UTIL.localStorage.setItem('transitionsToOnline', 0);
    OB.UTIL.resetNetworkInformation();
    OB.UTIL.resetNumberOfLogClientErrors();
    var uuid = OB.UTIL.get_UUID(),
      newCashUp = new OB.Model.CashUp({
        id: uuid,
        documentNo: null,
        netSales: OB.DEC.Zero,
        grossSales: OB.DEC.Zero,
        netPrepayments: OB.DEC.Zero,
        grossPrepayments: OB.DEC.Zero,
        netCreditPrepayments: OB.DEC.Zero,
        grossCreditPrepayments: OB.DEC.Zero,
        totalPrepayments: OB.DEC.Zero,
        netReturns: OB.DEC.Zero,
        grossReturns: OB.DEC.Zero,
        totalRetailTransactions: OB.DEC.Zero,
        creationDate: new Date().toISOString(),
        userId: OB.MobileApp.model.get('context').user.id,
        objToSend: null,
        cashTaxInfo: [],
        cashCloseInfo: [],
        isbeingprocessed: 'Y',
        posterminal: OB.MobileApp.model.get('terminal').id,
        isprocessed: 'N'
      });
    await OB.MobileApp.model.setDocumentNo(newCashUp);
    OB.Dal.save(
      newCashUp,
      function() {
        OB.MobileApp.model.get('terminal').cashUpId = uuid;
        if (lastCashupModel && lastCashupModel.get('isprocessed') === 'Y') {
          OB.info('[dupCashup] createNewCashup: lastCashup passed as param');
          var promises = [];
          OB.info('[dupCashup] LasCashup- 662');
          OB.UTIL.initializePaymentMethodCashup(
            JSON.parse(lastCashupModel.get('objToSend')).cashCloseInfo,
            null,
            false,
            promises
          );
          Promise.all(promises).then(callback);
        } else {
          // Get Info from the last Cashup
          //1. Search in local
          var criteria = {
            isprocessed: 'Y',
            _orderByClause: 'creationDate desc'
          };
          OB.Dal.find(
            OB.Model.CashUp,
            criteria,
            function(lastCashUp) {
              var lastCashUpPayments;
              if (lastCashUp.length !== 0) {
                OB.info(
                  '[dupCashup] createNewCashup: found lastCashup in local'
                );
                try {
                  if (lastCashUp.length > 1) {
                    OB.info(
                      '[dupCashup] createNewCashup: FOUND DUPLICATE PROCESSES CASHUP IN LOCAL'
                    );
                    OB.info(
                      '[dupCashup] createNewCashup: processed cashups in local id-0:' +
                        lastCashUp.at(0).id +
                        ' , id-1: ' +
                        lastCashUp.at(1).id
                    );
                  }
                  // eslint-disable-next-line no-empty
                } catch (e) {}
                var promises = [];
                lastCashUpPayments = JSON.parse(
                  lastCashUp.at(0).get('objToSend')
                ).cashCloseInfo;
                OB.info('[dupCashup] LasCashup- 704');
                OB.UTIL.initializePaymentMethodCashup(
                  lastCashUpPayments,
                  null,
                  false,
                  promises
                );
                Promise.all(promises).then(callback);
              } else {
                var service = 'org.openbravo.retail.posterminal.master.Cashup';
                //2. Search in server
                new OB.DS.Process(service).exec(
                  {
                    isprocessed: 'Y'
                  },
                  function(data) {
                    var promises = [];
                    if (data[0]) {
                      lastCashUp = new OB.Model.CashUp();
                      lastCashUp.set(data[0]);
                      lastCashUpPayments = lastCashUp.get(
                        'cashPaymentMethodInfo'
                      );
                      //lastCashUpPayments = JSON.parse(lastCashUp.get('cashPaymentMethodInfo'));
                      OB.info(
                        '[dupCashup] createNewCashup: found lastCashup in remote'
                      );
                    } else {
                      if (arguments[0].exception) {
                        OB.info(
                          '[dupCashup] createNewCashup: not found lastCashup in remote -> error and reload'
                        );
                        OB.UTIL.showConfirmation.display(
                          OB.I18N.getLabel('OBMOBC_Error'),
                          OB.I18N.getLabel('OBMOBC_NotEnoughDataInCache') +
                            OB.I18N.getLabel('OBMOBC_LoadingErrorBody'),
                          [
                            {
                              label: OB.I18N.getLabel('OBMOBC_Reload'),
                              action: function() {
                                window.location.reload();
                              }
                            }
                          ],
                          {
                            onShowFunction: function(popup) {
                              popup.$.headerCloseButton.hide();
                            },
                            autoDismiss: false
                          }
                        );
                        return;
                      } else {
                        // Set all  to 0
                        OB.info(
                          '[dupCashup] createNewCashup: not found lastCashup in remote -> set 0'
                        );
                        lastCashUpPayments = null;
                      }
                    }
                    OB.info('[dupCashup] LasCashup- 763');
                    OB.UTIL.initializePaymentMethodCashup(
                      lastCashUpPayments,
                      null,
                      true,
                      promises
                    );
                    Promise.all(promises).then(callback);
                  },
                  function() {
                    OB.info(
                      '[dupCashup] createNewCashup: error searching in remote -> reload'
                    );
                    OB.UTIL.showConfirmation.display(
                      OB.I18N.getLabel('OBMOBC_Error'),
                      OB.I18N.getLabel('OBMOBC_NotEnoughDataInCache') +
                        OB.I18N.getLabel('OBMOBC_LoadingErrorBody'),
                      [
                        {
                          label: OB.I18N.getLabel('OBMOBC_Reload'),
                          action: function() {
                            window.location.reload();
                          }
                        }
                      ],
                      {
                        onShowFunction: function(popup) {
                          popup.$.headerCloseButton.hide();
                        },
                        autoDismiss: false
                      }
                    );
                  }
                );
              }
            },
            function() {
              OB.info(
                '[dupCashup] createNewCashup: error searching in local -> reload'
              );
              OB.UTIL.showConfirmation.display(
                OB.I18N.getLabel('OBMOBC_Error'),
                OB.I18N.getLabel('OBMOBC_NotEnoughDataInCache') +
                  OB.I18N.getLabel('OBMOBC_LoadingErrorBody'),
                [
                  {
                    label: OB.I18N.getLabel('OBMOBC_Reload'),
                    action: function() {
                      window.location.reload();
                    }
                  }
                ],
                {
                  onShowFunction: function(popup) {
                    popup.$.headerCloseButton.hide();
                  },
                  autoDismiss: false
                }
              );
            }
          );
        }
      },
      function() {
        // error
      },
      true
    );
  };

  // add to array of promise objects
  OB.UTIL.initializePaymentMethodCashup = function(
    lastCashUpPayments,
    cashup,
    funcType,
    promises
  ) {
    OB.info('[dupCashup] initializePaymentMethodCashup: start');
    var promisesArePassedIn = promises;
    promises = promises || [];

    _.each(
      OB.MobileApp.model.get('payments'),
      function(payment) {
        var startingCash = 0,
          pAux,
          cashupId,
          deposits = payment.payment.totalDeposits,
          drops = payment.payment.totalDrops,
          prepayments = payment.payment.totalPrepayments,
          credit = payment.payment.totalCreditPrepayments;
        if (cashup) {
          cashupId = cashup.get('id');
        } else {
          cashupId = OB.MobileApp.model.get('terminal').cashUpId;
        }
        if (lastCashUpPayments) {
          pAux = lastCashUpPayments.filter(function(payMthd) {
            return payMthd.paymentTypeId === payment.payment.id;
          })[0];
          if (!OB.UTIL.isNullOrUndefined(pAux)) {
            // if the last cashup payments are read locally then their structure
            // is different from when reading from the server
            if (_.isObject(pAux.paymentMethod)) {
              startingCash = pAux.paymentMethod.amountToKeep;
            } else {
              startingCash = pAux.amountToKeep;
            }
            OB.info(
              '[dupCashup] LasCashup- 870 ' + JSON.stringify(lastCashUpPayments)
            );
          }
        }

        if (!deposits) {
          deposits = OB.DEC.Zero;
        }
        if (!drops) {
          drops = OB.DEC.Zero;
        }
        if (!prepayments) {
          prepayments = OB.DEC.Zero;
        }
        if (!credit) {
          credit = OB.DEC.Zero;
        }
        // If payment is active
        if (
          payment.payment.active === true ||
          (payment.payment.active === false && deposits !== 0 && drops !== 0)
        ) {
          // Set startingCash to zero on slave terminal and payment method is share or rounding
          if (
            (OB.POS.modelterminal.get('terminal').isslave &&
              payment.paymentMethod.isshared) ||
            payment.paymentMethod.isRounding
          ) {
            startingCash = OB.DEC.Zero;
            OB.info('[dupCashup - 1] startingCash:' + startingCash);
          }
          promises.push(
            new Promise(function(resolve, reject) {
              OB.Dal.save(
                new OB.Model.PaymentMethodCashUp({
                  id: OB.UTIL.get_UUID(),
                  paymentmethod_id: payment.payment.id,
                  searchKey: payment.payment.searchKey,
                  name: payment.payment._identifier,
                  startingCash: startingCash,
                  totalSales: OB.DEC.Zero,
                  totalReturns: OB.DEC.Zero,
                  totalDeposits: deposits,
                  totalDrops: drops,
                  totalPrepayments: prepayments,
                  totalCreditPrepayments: credit,
                  rate: payment.rate,
                  isocode: payment.isocode,
                  cashup_id: cashupId,
                  lineNo: payment.lineNo,
                  newPaymentMethod: true
                }),
                function() {
                  resolve();
                },
                function() {
                  reject();
                },
                true
              );
            })
          );
        }
      },
      this
    );

    // promises parameter not passed, execute right away to preserve api
    if (!promisesArePassedIn && promises.length > 0) {
      Promise.all(promises);
    }
  };

  // 1. call server for cashup info
  // 2. when returns delete current cashup info
  // 3. recreate
  OB.UTIL.rebuildCashupFromServer = function(callback, errorCallback) {
    OB.info('[dupCashup] rebuildCashupFromServer: start');
    var service = 'org.openbravo.retail.posterminal.master.Cashup';
    if (OB.MobileApp.model.hasPermission('OBMOBC_SynchronizedMode', true)) {
      OB.UTIL.showLoading(true);
    }
    new OB.DS.Process(service).exec(
      {
        isprocessed: 'N',
        isprocessedbo: 'N'
      },
      function(data) {
        if (data && data.exception) {
          var msg = data.exception.message
            ? data.exception.message
            : 'Unexpected error. ';
          OB.UTIL.showConfirmation.display(
            OB.I18N.getLabel('OBMOBC_TransactionFailedTitle'),
            OB.I18N.getLabel('OBMOBC_TransactionFailed', [msg]),
            [
              {
                isConfirmButton: true,
                label: OB.I18N.getLabel('OBMOBC_LblOk'),
                action: function() {
                  if (
                    OB.MobileApp.view.currentWindow !== 'retail.pointofsale'
                  ) {
                    OB.POS.navigate('retail.pointofsale');
                    return true;
                  }
                }
              }
            ]
          );
          if (errorCallback instanceof Function) {
            errorCallback();
          }
          return;
        }
        var afterDeleteCallback = function(cashupPaymentMethods) {
          var lastProcessedCashup = OB.UTIL.localStorage.getItem(
            'lastProcessedCashup'
          );
          // Found non processed cashups
          if (
            data[0] &&
            (!lastProcessedCashup || lastProcessedCashup !== data[0].id)
          ) {
            OB.info(
              '[dupCashup] rebuildCashupFromServer: found non processes cashups'
            );
            var cashUp = new OB.Model.CashUp();
            cashUp.set(data[0]);
            var cashUpCollection = new Backbone.Collection();
            cashUpCollection.push(cashUp);
            OB.UTIL.createNewCashupFromServer(
              cashUp,
              function() {
                OB.UTIL.composeCashupInfo(cashUpCollection, null, null);
                OB.UTIL.calculateCurrentCash(callback);
              },
              cashupPaymentMethods
            );
            OB.UTIL.localStorage.removeItem('lastProcessedCashup');
          } else {
            OB.info(
              '[dupCashup] rebuildCashupFromServer: not found non processes cashups'
            );
            OB.UTIL.createNewCashup(callback);
          }
        };
        // get actual payment method cashup from localdatabase
        OB.Dal.find(
          OB.Model.PaymentMethodCashUp,
          {},
          function(cashupPaymentMethods) {
            // remove the current cashup
            OB.info(
              '[dupCashup] rebuildCashupFromServer: remove current cashup'
            );
            OB.UTIL.handleTransactionStart(function(tx) {
              OB.Dal.removeAllInTransaction(tx, OB.Model.PaymentMethodCashUp);
              OB.Dal.removeAllInTransaction(tx, OB.Model.TaxCashUp);
              OB.Dal.removeAllInTransaction(tx, OB.Model.CashUp);
              OB.Dal.removeAllInTransaction(tx, OB.Model.CashManagement);
              OB.UTIL.handleTransactionEnd(() => {
                OB.info(
                  '[dupCashup] rebuildCashupFromServer: after remove current cashup'
                );
                afterDeleteCallback(cashupPaymentMethods);
              });
            });
          },
          function() {
            OB.info(
              '[dupCashup] rebuildCashupFromServer: not found actual payment method'
            );
            afterDeleteCallback();
          }
        );
      }
    );
  };

  OB.UTIL.initCashUp = function(
    callback,
    errorCallback,
    skipSearchBackend,
    lastCashupModel
  ) {
    //1. Search non processed cashup in local DB
    //2. Search non processed cashup in backoffice DB
    //2.1 Search payments and taxes
    //3. Create new Cashup
    //3.1 Using processed cashup info in local or using processed cashup info in Back office
    OB.info('[dupCashup] init cashup: start');
    var criteria = {
      isprocessed: 'N',
      _orderByClause: 'creationDate desc'
    };
    if (!lastCashupModel) {
      OB.Dal.find(OB.Model.CashUp, criteria, function(cashUp) {
        //OB.Dal.find success
        if (cashUp.length === 0) {
          var processedCriteria = {
            isprocessed: 'Y',
            _orderByClause: 'creationDate desc'
          };
          OB.Dal.find(OB.Model.CashUp, processedCriteria, function(
            cashUpProcessed
          ) {
            if (cashUpProcessed.length === 0) {
              if (!skipSearchBackend) {
                var service = 'org.openbravo.retail.posterminal.master.Cashup';
                // Search in the backoffice
                new OB.DS.Process(service).exec(
                  {
                    isprocessed: 'N',
                    isprocessedbo: 'N'
                  },
                  function(data) {
                    // Found non processed cashups
                    if (data && data.exception) {
                      errorCallback();
                    } else if (
                      data &&
                      _.isArray(data) &&
                      data.length > 0 &&
                      data[0]
                    ) {
                      OB.info(
                        '[dupCashup] init cashup: found ' +
                          data.length +
                          ' non processed cashups in remote'
                      );
                      cashUp = new OB.Model.CashUp();
                      cashUp.set(data[0]);
                      var cashUpCollection = new Backbone.Collection();
                      cashUpCollection.push(cashUp);
                      OB.UTIL.createNewCashupFromServer(cashUp, function() {
                        OB.UTIL.composeCashupInfo(cashUpCollection, null, null);
                        OB.UTIL.calculateCurrentCash(callback);
                      });
                    } else {
                      OB.info(
                        '[dupCashup] init cashup: not found non processed cashups in remote'
                      );
                      OB.UTIL.createNewCashup(callback);
                    }
                  }
                );
              } else {
                OB.info('[dupCashup] init cashup: skipSearchBackend');
                OB.UTIL.createNewCashup(callback);
              }
            } else {
              OB.info(
                '[dupCashup] init cashup: found ' +
                  cashUpProcessed.length +
                  ' processed cashups in the backend'
              );
              try {
                if (cashUpProcessed.length > 1) {
                  OB.info(
                    '[dupCashup] init cashup: processed cashups in backend id-0:' +
                      cashUpProcessed.at(0).id +
                      ' , id-1: ' +
                      cashUpProcessed.at(1).id
                  );
                }
                // eslint-disable-next-line no-empty
              } catch (e) {}
              OB.UTIL.createNewCashup(callback);
            }
          });
        } else {
          OB.info(
            '[dupCashup] init cashup: found ' +
              cashUp.length +
              ' no processed cashups in local'
          );
          try {
            if (cashUp.length > 1) {
              OB.info('[dupCashup] MORE THAN ONE LOCAL CASHUP');
              OB.info(
                '[dupCashup] id-0:' +
                  cashUp.at(0).id +
                  ' , id-1: ' +
                  cashUp.at(1).id
              );
            }
            // eslint-disable-next-line no-empty
          } catch (e) {}
          OB.UTIL.createCashupPaymentMethods(cashUp.at(0), callback);
        }
      });
    } else {
      if (lastCashupModel.get('isprocessed') === 'Y') {
        OB.info(
          '[dupCashup] init cashup: last cashup passed as param and is processed'
        );
        OB.UTIL.createNewCashup(callback, lastCashupModel);
      } else {
        OB.info(
          '[dupCashup] init cashup: last cashup passed as param and is not processed'
        );
        OB.UTIL.createCashupPaymentMethods(lastCashupModel, callback);
      }
    }
  };
  OB.UTIL.createCashupPaymentMethods = function(cashUp, callback) {
    if (!OB.UTIL.isNullOrUndefined(OB.MobileApp.model.get('terminal'))) {
      OB.MobileApp.model.get('terminal').cashUpId = cashUp.get('id');
    }
    OB.Dal.find(
      OB.Model.PaymentMethodCashUp,
      {
        cashup_id: cashUp.get('id')
      },
      function(lastCashUpPayments) {
        //We add new payment methods to local ddbb
        _.each(
          OB.MobileApp.model.get('payments'),
          function(payment) {
            var pAux,
              startingCash = 0;
            if (lastCashUpPayments) {
              pAux = lastCashUpPayments.filter(function(payMthd) {
                return payMthd.get('paymentmethod_id') === payment.payment.id;
              })[0];
              if (
                OB.UTIL.isNullOrUndefined(pAux) &&
                payment.payment.active === true
              ) {
                OB.info('[dupCashup-2] startingCash:' + startingCash);
                OB.Dal.save(
                  new OB.Model.PaymentMethodCashUp({
                    id: OB.UTIL.get_UUID(),
                    paymentmethod_id: payment.payment.id,
                    searchKey: payment.payment.searchKey,
                    name: payment.payment._identifier,
                    startingCash: startingCash,
                    totalSales: OB.DEC.Zero,
                    totalReturns: OB.DEC.Zero,
                    totalDeposits: OB.DEC.Zero,
                    totalDrops: OB.DEC.Zero,
                    totalPrepayments: OB.DEC.Zero,
                    totalCreditPrepayments: OB.DEC.Zero,
                    rate: payment.rate,
                    isocode: payment.isocode,
                    cashup_id: cashUp.get('id'),
                    lineNo: payment.lineNo,
                    newPaymentMethod: true
                  }),
                  null,
                  null,
                  true
                );
              } else if (!OB.UTIL.isNullOrUndefined(pAux)) {
                if (pAux.get('name') !== payment.payment._identifier) {
                  pAux.set('name', payment.payment._identifier);
                  OB.Dal.save(pAux);
                }
              }
            }
          },
          function(lastCashUpPayments) {
            //We remove old payment methods from the local ddbb
            //_.each(lastCashUpPayments.models, function (lastCashUpPayment) {
            //  OB.UTIL.deleteUnactivePaymentMethod(lastCashUpPayment);
            //}, this);
          }
        );

        //We do not need to wait to execute callback. Callback should not be affected by this process.
        if (callback) {
          callback();
        }
      },
      function() {
        //in case of error
        if (callback) {
          callback();
        }
      },
      this
    );
  };
  OB.UTIL.deleteUnactivePaymentMethod = function(lastCashUpPayment) {
    var pAux,
      payments = OB.MobileApp.model.get('payments');
    if (payments) {
      pAux = payments.filter(function(payMthd) {
        return lastCashUpPayment.get('paymentmethod_id') === payMthd.payment.id;
      })[0];
      if (
        (OB.UTIL.isNullOrUndefined(pAux) || pAux.get('active') === true) &&
        lastCashUpPayment.get('totalReturns') === OB.DEC.Zero &&
        lastCashUpPayment.get('totalSales') === OB.DEC.Zero &&
        lastCashUpPayment.get('totalDepostis') === OB.DEC.Zero &&
        lastCashUpPayment.get('totalDrops') === OB.DEC.Zero
      ) {
        OB.Dal.remove(lastCashUpPayment, null, function(tx, err) {
          OB.UTIL.showError(err);
        });
      }
    }
  };
  OB.UTIL.sumCashManagementToCashup = function(payment, callback, tx) {
    if (!OB.UTIL.isNullOrUndefined(payment)) {
      var cashupId = payment.get('cashup_id'),
        criteria = {
          cashup_id: cashupId,
          paymentmethod_id: payment.get('paymentMethodId')
        };

      OB.Dal.findInTransaction(
        tx,
        OB.Model.PaymentMethodCashUp,
        criteria,
        function(paymentMethods) {
          if (paymentMethods.length > 0) {
            var paymentMethod = paymentMethods.at(0),
              totalDeposits = paymentMethod.get('totalDeposits'),
              totalDrops = paymentMethod.get('totalDrops');
            totalDeposits = OB.DEC.add(
              totalDeposits,
              payment.get('totalDeposits')
            );
            paymentMethod.set('totalDeposits', totalDeposits);
            totalDrops = OB.DEC.add(totalDrops, payment.get('totalDrops'));
            paymentMethod.set('totalDrops', totalDrops);
            //set used in transaction payment methods to true
            paymentMethod.set('usedInCurrentTrx', true);
            OB.Dal.saveInTransaction(
              tx,
              paymentMethod,
              function(success) {
                // Success
                OB.Dal.findInTransaction(
                  tx,
                  OB.Model.CashUp,
                  {
                    id: cashupId
                  },
                  function(cashUpObj) {
                    OB.UTIL.composeCashupInfo(cashUpObj, null, callback, tx);
                  }
                );
              },
              function(error) {
                // Error
              }
            );
          }
        }
      );
    } else {
      if (callback) {
        callback();
      }
    }
  };
  OB.UTIL.calculateCurrentCash = function(callback, tx, lastCashup) {
    OB.Dal.findInTransaction(
      tx,
      OB.Model.CashUp,
      {
        isprocessed: 'N'
      },
      function(cashUp) {
        OB.Dal.findInTransaction(
          tx,
          OB.Model.PaymentMethodCashUp,
          {
            cashup_id:
              cashUp.length === 1
                ? cashUp.at(0).get('id')
                : lastCashup
                ? lastCashup.get('id')
                : null
          },
          function(payMthds) {
            //OB.Dal.find success
            _.each(
              OB.MobileApp.model.get('payments'),
              function(paymentType, index) {
                var cash = 0,
                  auxPay = payMthds.filter(function(payMthd) {
                    return (
                      payMthd.get('paymentmethod_id') === paymentType.payment.id
                    );
                  })[0];
                if (!auxPay) {
                  //We cannot find this payment in local database, it must be a new payment method, we skip it.
                  return;
                }
                auxPay.set('_id', paymentType.payment.searchKey);
                auxPay.set('isocode', paymentType.isocode);
                auxPay.set('paymentMethod', paymentType.paymentMethod);
                auxPay.set('id', paymentType.payment.id);
                var startingCash = auxPay.get('startingCash'),
                  totalSales = auxPay.get('totalSales'),
                  totalPrepayments = auxPay.get('totalPrepayments'),
                  totalReturns = auxPay.get('totalReturns'),
                  totalDeps = auxPay.get('totalDeposits'),
                  totalDrops = auxPay.get('totalDrops'),
                  totalCreditPrepayments = auxPay.get('totalCreditPrepayments'),
                  payment =
                    OB.MobileApp.model.paymentnames[
                      paymentType.payment.searchKey
                    ];

                if (!totalDeps) {
                  totalDeps = 0;
                }
                if (!totalDrops) {
                  totalDrops = 0;
                }
                var cashMgmt = OB.DEC.sub(totalDeps, totalDrops);
                cash = OB.DEC.add(
                  OB.DEC.add(
                    startingCash,
                    OB.DEC.sub(
                      OB.DEC.add(totalSales, totalPrepayments),
                      OB.DEC.add(totalReturns, totalCreditPrepayments)
                    )
                  ),
                  cashMgmt
                );
                payment.currentCash = OB.UTIL.currency.toDefaultCurrency(
                  payment.paymentMethod.currency,
                  cash
                );
                payment.foreignCash = OB.UTIL.currency.toForeignCurrency(
                  payment.paymentMethod.currency,
                  payment.currentCash
                );
              },
              this
            );
            if (typeof callback === 'function') {
              callback();
            }
          }
        );
      }
    );
  };

  OB.UTIL.getPaymethodCashUp = function(payMthds, objToSend, cashUp, tx) {
    _.each(
      OB.MobileApp.model.get('payments'),
      function(curModel) {
        var cashPaymentMethodInfo = {
          paymentMethodId: 0,
          name: '',
          id: '',
          searchKey: '',
          startingCash: 0,
          totalSales: 0,
          totalReturns: 0,
          totalPrepayments: 0,
          totalCreditPrepayments: 0,
          rate: 0,
          isocode: 0
        };
        cashPaymentMethodInfo.paymentMethodId = curModel.payment.id;
        cashPaymentMethodInfo.name = curModel.payment.name;
        cashPaymentMethodInfo.searchKey = curModel.payment.searchKey;
        var auxPay = payMthds.filter(function(payMthd) {
          return payMthd.get('paymentmethod_id') === curModel.payment.id;
        })[0];
        if (!auxPay) {
          //We cannot find this payment in local database, it must be a new payment method, we skip it.
          return;
        }
        cashPaymentMethodInfo.id = auxPay.get('id');
        cashPaymentMethodInfo.startingCash = auxPay.get('startingCash');
        OB.info(
          '[dupCashup-4] startingCash:' + cashPaymentMethodInfo.startingCash
        );
        cashPaymentMethodInfo.totalSales = auxPay.get('totalSales');
        cashPaymentMethodInfo.totalReturns = auxPay.get('totalReturns');
        cashPaymentMethodInfo.totalDeposits = auxPay.get('totalDeposits');
        cashPaymentMethodInfo.totalDrops = auxPay.get('totalDrops');
        cashPaymentMethodInfo.totalPrepayments = auxPay.get('totalPrepayments');
        cashPaymentMethodInfo.totalCreditPrepayments = auxPay.get(
          'totalCreditPrepayments'
        );
        cashPaymentMethodInfo.rate = curModel.rate;
        cashPaymentMethodInfo.isocode = curModel.isocode;
        cashPaymentMethodInfo.usedInCurrentTrx = auxPay.get('usedInCurrentTrx');
        cashPaymentMethodInfo.newPaymentMethod = auxPay.get('newPaymentMethod');
        cashPaymentMethodInfo.paymentmethod_id = auxPay.get('paymentmethod_id');
        objToSend.get('cashPaymentMethodInfo').push(cashPaymentMethodInfo);
        cashUp.at(0).set('objToSend', JSON.stringify(objToSend));
      },
      this
    );
    var i;
    for (i = 0; i < payMthds.length; i++) {
      payMthds.at(i).set('newPaymentMethod', false);
      OB.Dal.saveInTransaction(tx, payMthds.at(i), null, null, false);
    }
  };

  OB.UTIL.saveComposeInfo = function(me, callback, objToSend, cashUp, tx) {
    cashUp.at(0).set('userId', OB.MobileApp.model.get('context').user.id);
    objToSend.set('userId', OB.MobileApp.model.get('context').user.id);
    objToSend.set(
      'organization',
      OB.MobileApp.model.get('terminal').organization
    );
    cashUp.at(0).set('objToSend', JSON.stringify(objToSend));
    OB.Dal.saveInTransaction(
      tx,
      cashUp.at(0),
      function() {
        if (callback) {
          callback(cashUp, me);
        }
      },
      null
    );
  };

  OB.UTIL.getTaxCashUp = function(taxcashups, objToSend, cashUp) {
    _.each(
      taxcashups.models,
      function(currentTax) {
        var cashTaxInfo = {
          name: '',
          amount: 0,
          baseAmount: 0,
          orderType: 0,
          cashupId: '',
          id: '',
          taxId: ''
        };
        cashTaxInfo.name = currentTax.get('name');
        cashTaxInfo.amount = currentTax.get('amount');
        cashTaxInfo.baseAmount = currentTax.get('baseAmount');
        cashTaxInfo.orderType = currentTax.get('orderType');
        cashTaxInfo.cashupId = currentTax.get('cashup_id');
        cashTaxInfo.id = currentTax.get('id');
        cashTaxInfo.taxId = currentTax.get('tax_id');
        objToSend.get('cashTaxInfo').push(cashTaxInfo);
        cashUp.at(0).set('objToSend', JSON.stringify(objToSend));
      },
      this
    );
  };

  OB.UTIL.composeCashupInfo = function(cashUp, me, callback, tx) {
    cashUp.at(0).set('lastcashupeportdate', OB.I18N.normalizeDate(new Date()));
    cashUp
      .at(0)
      .set(
        'transitionsToOnline',
        OB.UTIL.localStorage.getItem('transitionsToOnline')
      );
    cashUp
      .at(0)
      .set('logclientErrors', OB.UTIL.localStorage.getItem('logclientErrors'));
    if (
      !OB.UTIL.isNullOrUndefined(
        OB.UTIL.localStorage.getItem('totalLatencyTime')
      )
    ) {
      cashUp
        .at(0)
        .set(
          'averageLatency',
          parseInt(OB.UTIL.localStorage.getItem('totalLatencyTime'), 10) /
            parseInt(OB.UTIL.localStorage.getItem('totalLatencyMeasures'), 10)
        );
    }
    if (
      !OB.UTIL.isNullOrUndefined(
        OB.UTIL.localStorage.getItem('totalUploadBandwidth')
      )
    ) {
      cashUp
        .at(0)
        .set(
          'averageUploadBandwidth',
          parseInt(OB.UTIL.localStorage.getItem('totalUploadBandwidth'), 10) /
            parseInt(OB.UTIL.localStorage.getItem('totalUploadMeasures'), 10)
        );
    }
    if (
      !OB.UTIL.isNullOrUndefined(
        OB.UTIL.localStorage.getItem('totalDownloadBandwidth')
      )
    ) {
      cashUp
        .at(0)
        .set(
          'averageDownloadBandwidth',
          parseInt(OB.UTIL.localStorage.getItem('totalDownloadBandwidth'), 10) /
            parseInt(OB.UTIL.localStorage.getItem('totalDownloadMeasures'), 10)
        );
    }
    cashUp
      .at(0)
      .set(
        'obposSequencenumber',
        OB.App.State.getState().DocumentSequence.cashupslastassignednum
          .sequenceNumber
      );

    var objToSend = new Backbone.Model({
      posterminal: OB.MobileApp.model.get('terminal').id,
      posTerminal: OB.MobileApp.model.get('terminal').id,
      id: cashUp.at(0).get('id'),
      documentNo: cashUp.at(0).get('documentNo'),
      isprocessed: cashUp.at(0).get('isprocessed'),
      isbeingprocessed: cashUp.at(0).get('isbeingprocessed'),
      netSales: cashUp.at(0).get('netSales'),
      grossSales: cashUp.at(0).get('grossSales'),
      netPrepayments: cashUp.at(0).get('netPrepayments'),
      grossPrepayments: cashUp.at(0).get('grossPrepayments'),
      netCreditPrepayments: cashUp.at(0).get('netCreditPrepayments'),
      grossCreditPrepayments: cashUp.at(0).get('grossCreditPrepayments'),
      netReturns: cashUp.at(0).get('netReturns'),
      grossReturns: cashUp.at(0).get('grossReturns'),
      totalRetailTransactions: cashUp.at(0).get('totalRetailTransactions'),
      totalPrepayments: cashUp.at(0).get('totalPrepayments'),
      cashPaymentMethodInfo: [],
      cashTaxInfo: [],
      cashCloseInfo: [],
      cashUpDate: '',
      creationDate: new Date(cashUp.at(0).get('creationDate')).toISOString(),
      lastcashupeportdate: cashUp.at(0).get('lastcashupeportdate'),
      transitionsToOnline: cashUp.at(0).get('transitionsToOnline'),
      logclientErrors: cashUp.at(0).get('logclientErrors'),
      averageLatency: cashUp.at(0).get('averageLatency'),
      averageUploadBandwidth: cashUp.at(0).get('averageUploadBandwidth'),
      averageDownloadBandwidth: cashUp.at(0).get('averageDownloadBandwidth'),
      obposSequencenumber: cashUp.at(0).get('obposSequencenumber')
    });

    //process the payment method cash ups
    OB.Dal.findInTransaction(
      tx,
      OB.Model.PaymentMethodCashUp,
      {
        cashup_id: cashUp.at(0).get('id'),
        _orderByClause: 'name asc'
      },
      function(payMthds) {
        OB.UTIL.getPaymethodCashUp(payMthds, objToSend, cashUp, tx);

        //process the taxs cash ups
        OB.Dal.findInTransaction(
          tx,
          OB.Model.TaxCashUp,
          {
            cashup_id: cashUp.at(0).get('id'),
            _orderByClause: 'name asc'
          },
          function(taxcashups) {
            OB.UTIL.getTaxCashUp(taxcashups, objToSend, cashUp);
            OB.UTIL.saveComposeInfo(me, callback, objToSend, cashUp, tx);
          }
        );
      }
    );
  };

  OB.UTIL.updateCashupCreationDate = function() {
    OB.Dal.get(
      OB.Model.CashUp,
      OB.MobileApp.model.get('terminal').cashUpId,
      function(cashup) {
        if (cashup) {
          cashup.set('creationDate', OB.I18N.normalizeDate(new Date()));
          OB.Dal.save(cashup);
        }
      }
    );
  };

  OB.UTIL.closeCashAddPaymentWithMovement = function(
    paymentWithMovement,
    values
  ) {
    _.each(values, function(value) {
      var searchKey = value.get('searchKey');
      var item = _.find(paymentWithMovement, function(p) {
        return p.searchKey === searchKey;
      });
      if (!item && value.get('paymentMethodId')) {
        paymentWithMovement.push({
          searchKey: searchKey
        });
        var paymentMethod = _.find(OB.MobileApp.model.get('payments'), function(
          p
        ) {
          return p.payment.id === value.get('paymentMethodId');
        });
        if (paymentMethod) {
          searchKey = paymentMethod.payment.searchKey;
          item = _.find(paymentWithMovement, function(p) {
            return p.searchKey === searchKey;
          });
        }
      }
      if (!item && value.get('amount') !== 0) {
        paymentWithMovement.push({
          searchKey: searchKey
        });
      }
    });
  };

  OB.UTIL.closeCashAddPaymentWithSummaryMovement = function(
    paymentWithMovement,
    values
  ) {
    _.each(values, function(value) {
      var item = _.find(paymentWithMovement, function(p) {
        return p.searchKey === value.get('searchKey');
      });
      if (!item && value.get('value') !== 0) {
        paymentWithMovement.push({
          searchKey: value.get('searchKey')
        });
      }
    });
  };

  OB.UTIL.closeCashGetPaymentWithMovement = function(
    paymentWithMovement,
    values
  ) {
    var filtered = _.filter(values, function(value) {
      var item = _.find(paymentWithMovement, function(p) {
        return p.searchKey === value.get('searchKey');
      });
      return item !== undefined;
    });
    return filtered;
  };
  OB.UTIL.getDeliveryGrossAmount = function(order) {
    return order.get('lines').models.reduce((sum, line) => {
      if (
        line.get('obrdmDeliveryMode') &&
        line.get('obrdmDeliveryMode') === 'PickAndCarry'
      ) {
        return OB.DEC.add(sum, line.get('lineGrossAmount'));
      }
      return sum;
    }, OB.DEC.Zero);
  };
  OB.UTIL.getUndeliveryGrossAmount = function(order) {
    return order.get('lines').models.reduce((sum, line) => {
      if (
        line.get('qty') > 0 &&
        line.get('obrdmDeliveryMode') &&
        line.get('obrdmDeliveryMode') !== 'PickAndCarry'
      ) {
        return OB.DEC.add(sum, line.get('lineGrossAmount'));
      }
      return sum;
    }, OB.DEC.Zero);
  };
  OB.UTIL.getUndeliveryGrossCreditAmount = function(order) {
    return order.get('lines').models.reduce((sum, line) => {
      if (
        line.get('qty') < 0 &&
        ((line.get('obrdmDeliveryMode') &&
          line.get('obrdmDeliveryMode') !== 'PickAndCarry') ||
          order.has('norcusPaiddeposit'))
      ) {
        return OB.DEC.add(sum, line.get('lineGrossAmount'));
      }
      return sum;
    }, OB.DEC.Zero);
  };

  OB.UTIL.calculatePrepayments = function(
    line,
    prepaymentGrossAmount,
    prepaymentsAmount,
    taxes
  ) {
    const unitPercent = OB.DEC.div(
      line.get('grossUnitPrice'),
      prepaymentGrossAmount,
      10
    );
    const depositAmountForUnit = OB.DEC.mul(prepaymentsAmount, unitPercent);
    const lineGrossPrepayments = OB.DEC.mul(
      depositAmountForUnit,
      line.get('qty')
    );
    // const tax = Object.values(taxes).find(t => t.id === line.get('tax'));
    const tax = taxes[line.get('tax')];
    const lineNetPrepayments = OB.DEC.div(
      lineGrossPrepayments,
      OB.DEC.add(1, OB.DEC.div(tax.rate, 100))
    );
    return {
      lineNetPrepayments,
      lineGrossPrepayments
    };
  };
  OB.UTIL.updateCashupWhenIssueSalesOrder = async function(lines, tx) {
    return new Promise(resolve => {
      OB.Dal.findInTransaction(
        tx,
        OB.Model.CashUp,
        {
          isprocessed: 'N'
        },
        function(cashUpModels) {
          let taxAmount;
          let baseTaxAmount;
          let cashuptaxes = [];
          const cashUp = cashUpModels.at(0);
          lines.forEach(line => {
            line.taxes.forEach(taxLine => {
              cashUp.set(
                'netPrepayments',
                OB.DEC.sub(cashUp.get('netPrepayments'), line.linenetamount)
              );
              cashUp.set(
                'grossPrepayments',
                OB.DEC.sub(cashUp.get('grossPrepayments'), line.lineGrossAmount)
              );

              cashUp.set(
                'netSales',
                OB.DEC.add(cashUp.get('netSales'), line.linenetamount)
              );
              cashUp.set(
                'grossSales',
                OB.DEC.add(cashUp.get('grossSales'), line.lineGrossAmount)
              );
              taxAmount = OB.DEC.sub(line.lineGrossAmount, line.linenetamount);
              baseTaxAmount = line.linenetamount;
              if (taxAmount != null) {
                cashuptaxes.push({
                  taxId: taxLine.taxId,
                  taxName: taxLine.identifier,
                  taxAmount: -taxAmount,
                  taxBaseAmount: baseTaxAmount,
                  taxOrderType: '2',
                  cashupID: cashUp.get('id')
                });
                cashuptaxes.push({
                  taxId: taxLine.taxId,
                  taxName: taxLine.identifier,
                  taxAmount: taxAmount,
                  taxBaseAmount: baseTaxAmount,
                  taxOrderType: '0',
                  cashupID: cashUp.get('id')
                });
              }
            });
          });
          OB.Dal.save(cashUp);
          findAndSave(
            cashuptaxes,
            0,
            function() {
              OB.UTIL.composeCashupInfo(
                cashUpModels,
                null,
                function() {
                  resolve(cashUp);
                },
                tx
              );
            },
            tx
          );
        }
      );
    });
  };
  OB.UTIL.updateCashupWhenDeliveryOrder = async function(cashUp, order, tx) {
    return new Promise(resolve => {
      let taxAmount;
      let baseTaxAmount;
      let cashuptaxes = [];
      const hasPrepayments = order
        .get('lines')
        .models.some(
          line =>
            line.get('obrdmDeliveryMode') &&
            line.get('obrdmDeliveryMode') !== 'PickAndCarry'
        );
      if (hasPrepayments && order.getPaymentStatus().done) {
        let undeliveredGrossAmount = OB.UTIL.getUndeliveryGrossAmount(order);
        let prepaymentsAmount =
          order.has('deposits') && order.get('deposits').length > 0
            ? order
                .get('deposits')
                .reduce(
                  (sum, deposit) => OB.DEC.add(sum, deposit.depositGrossAmount),
                  0
                )
            : 0;
        _.each(order.get('lines').models, function(line) {
          if (
            line.get('obrdmDeliveryMode') &&
            line.get('obrdmDeliveryMode') !== 'PickAndCarry'
          ) {
            if (!line.has('linenetamount') && line.has('net')) {
              line.set('linenetamount', line.get('net'));
            }
            if (!line.has('taxes') && line.has('taxLines')) {
              line.set(
                'taxes',
                Object.keys(line.get('taxLines')).map(key => {
                  let taxLine = line.get('taxLines')[key];
                  let tax = {
                    taxId: taxLine.id,
                    taxableAmount: taxLine.net,
                    identifier: taxLine.name,
                    taxRate: taxLine.rate,
                    taxAmount: taxLine.amount
                  };
                  return tax;
                })
              );
            }
            const {
              lineNetPrepayments,
              lineGrossPrepayments
            } = OB.UTIL.calculatePrepayments(
              line,
              undeliveredGrossAmount,
              prepaymentsAmount,
              order.get('taxes')
            );
            cashUp
              .at(0)
              .set(
                'netPrepayments',
                OB.DEC.sub(
                  cashUp.at(0).get('netPrepayments'),
                  lineNetPrepayments
                )
              );
            cashUp
              .at(0)
              .set(
                'grossPrepayments',
                OB.DEC.sub(
                  cashUp.at(0).get('grossPrepayments'),
                  lineGrossPrepayments
                )
              );
            cashUp
              .at(0)
              .set(
                'netSales',
                OB.DEC.add(
                  cashUp.at(0).get('netSales'),
                  line.get('linenetamount')
                )
              );
            cashUp
              .at(0)
              .set(
                'grossSales',
                OB.DEC.add(
                  cashUp.at(0).get('grossSales'),
                  line.get('lineGrossAmount')
                )
              );
            taxAmount = OB.DEC.sub(lineGrossPrepayments, lineNetPrepayments);
            baseTaxAmount = lineNetPrepayments;
            let taxId = line.get('tax');
            let taxName = line.get('taxes')[0].identifier;
            if (taxAmount != null) {
              cashuptaxes.push({
                taxId: taxId,
                taxName: taxName,
                taxAmount: -taxAmount,
                taxBaseAmount: -baseTaxAmount,
                taxOrderType: '2',
                cashupID: cashUp.at(0).get('id')
              });
            }
            taxAmount = OB.DEC.sub(
              line.get('lineGrossAmount'),
              line.get('linenetamount')
            );
            baseTaxAmount = line.get('linenetamount');
            if (taxAmount != null) {
              cashuptaxes.push({
                taxId: taxId,
                taxName: taxName,
                taxAmount: taxAmount,
                taxBaseAmount: baseTaxAmount,
                taxOrderType: '0',
                cashupID: cashUp.at(0).get('id')
              });
            }
          }
        });

        if (
          cashUp.at(0).get('netPrepayments') > 0 &&
          cashUp.at(0).get('netPrepayments') <= 0.02
        ) {
          cashUp.at(0).set('netPrepayments', OB.DEC.Zero);
        }
        OB.Dal.save(cashUp.at(0));
        findAndSave(
          cashuptaxes,
          0,
          function() {
            OB.UTIL.composeCashupInfo(
              cashUp,
              null,
              function() {
                resolve();
              },
              tx
            );
          },
          tx
        );
      } else {
        resolve();
      }
    });
  };
})();
