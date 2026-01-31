/*
 ************************************************************************************
 * Copyright (C) 2020-2025 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global OB, enyo */

enyo.kind({
  kind: 'OB.OBPOSCloseCash.UI.PostPrintClose',
  name: 'OB.OBPOSCashUp.UI.PostPrintClose',
  transactionComponents: [
    {
      kind: 'OBPOSCloseCash.UI.ppc_transactionsTable',
      name: 'transactionsTable',
      classes:
        'obObPosCloseCashUiPostPrintClose-wrapper-components-body-container2-container1'
    },
    {
      classes:
        'obObPosCloseCashUiPostPrintClose-wrapper-components-body-container2-element1'
    },
    {
      classes:
        'obObPosCloseCashUiPostPrintClose-wrapper-components-body-container2-element2'
    }
  ],
  componentInitialization: function() {
    this.model.get('closeCashReport').on('add', closeCashReport => {
      this.$.transactionContainer.$.transactionsTable.$.sales.setValue(
        'netsales',
        closeCashReport.get('netSales')
      );
      this.$.transactionContainer.$.transactionsTable.$.sales.setCollection(
        closeCashReport.get('salesTaxes')
      );
      this.$.transactionContainer.$.transactionsTable.$.sales.setValue(
        'totalsales',
        closeCashReport.get('grossSales')
      );

      this.$.transactionContainer.$.transactionsTable.$.returns.setValue(
        'netreturns',
        closeCashReport.get('netReturns')
      );
      this.$.transactionContainer.$.transactionsTable.$.returns.setCollection(
        closeCashReport.get('returnsTaxes')
      );
      this.$.transactionContainer.$.transactionsTable.$.returns.setValue(
        'totalreturns',
        closeCashReport.get('grossReturns')
      );

      this.$.transactionContainer.$.transactionsTable.$.totaltransactions.setValue(
        'totaltransactionsline',
        closeCashReport.get('totalRetailTransactions')
      );

      this.$.transactionContainer.$.transactionsTable.$.prepayments.setValue(
        'netprepayments',
        closeCashReport.get('netPrepayments')
      );
      this.$.transactionContainer.$.transactionsTable.$.prepayments.setCollection(
        closeCashReport.get('prepaymentTaxes')
      );
      this.$.transactionContainer.$.transactionsTable.$.prepayments.setValue(
        'grossprepayments',
        closeCashReport.get('grossPrepayments')
      );
      this.$.transactionContainer.$.transactionsTable.$.creditprepayments.setValue(
        'netcreditprepayments',
        closeCashReport.get('netCreditPrepayments')
      );
      this.$.transactionContainer.$.transactionsTable.$.creditprepayments.setCollection(
        closeCashReport.get('creditPrepaymentTaxes')
      );
      this.$.transactionContainer.$.transactionsTable.$.creditprepayments.setValue(
        'grosscreditprepayments',
        closeCashReport.get('grossCreditPrepayments')
      );
      this.$.transactionContainer.$.transactionsTable.$.creditprepayments.setValue(
        'totalprepayments',
        closeCashReport.get('totalPrepayments')
      );

      if (!OB.POS.modelterminal.get('terminal').ismaster) {
        this.closeCashReportChanged(closeCashReport);
      }
    });
  },
  modelChanger: function() {
    this.$.transactionContainer.$.transactionsTable.$.sales.setValue(
      'netsales',
      this.model.get('netSales')
    );
    this.$.transactionContainer.$.transactionsTable.$.sales.setCollection(
      this.model.get('salesTaxes')
    );
    this.$.transactionContainer.$.transactionsTable.$.sales.setValue(
      'totalsales',
      this.model.get('grossSales')
    );

    this.$.transactionContainer.$.transactionsTable.$.returns.setValue(
      'netreturns',
      this.model.get('netReturns')
    );
    this.$.transactionContainer.$.transactionsTable.$.returns.setCollection(
      this.model.get('returnsTaxes')
    );
    this.$.transactionContainer.$.transactionsTable.$.returns.setValue(
      'totalreturns',
      this.model.get('grossReturns')
    );

    this.$.transactionContainer.$.transactionsTable.$.totaltransactions.setValue(
      'totaltransactionsline',
      this.model.get('totalRetailTransactions')
    );
    this.$.transactionContainer.$.transactionsTable.$.prepayments.setValue(
      'netprepayments',
      this.model.get('netPrepayments')
    );
    this.$.transactionContainer.$.transactionsTable.$.prepayments.setCollection(
      this.model.get('prepaymentTaxes')
    );
    this.$.transactionContainer.$.transactionsTable.$.prepayments.setValue(
      'grossprepayments',
      this.model.get('grossPrepayments')
    );
    this.$.transactionContainer.$.transactionsTable.$.creditprepayments.setValue(
      'netcreditprepayments',
      this.model.get('netCreditPrepayments')
    );
    this.$.transactionContainer.$.transactionsTable.$.creditprepayments.setCollection(
      this.model.get('creditPrepaymentTaxes')
    );
    this.$.transactionContainer.$.transactionsTable.$.creditprepayments.setValue(
      'grosscreditprepayments',
      this.model.get('grossCreditPrepayments')
    );
    this.$.transactionContainer.$.transactionsTable.$.creditprepayments.setValue(
      'totalprepayments',
      this.model.get('totalPrepayments')
    );
  },
  stepDisplayer: function() {
    if (
      OB.MobileApp.model.hasPermission('OBPOS_HideCashUpInfoToCashier', true)
    ) {
      this.$.transactionContainer.$.transactionsTable.hide();
    } else {
      this.$.transactionContainer.$.transactionsTable.show();
    }
  }
});
