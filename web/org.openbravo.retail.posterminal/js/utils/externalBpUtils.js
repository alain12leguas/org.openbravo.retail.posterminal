/*
 ************************************************************************************
 * Copyright (C) 2020-2021 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global OB */

// Returns true if extbpEnabled is enabled
OB.UTIL.externalBp = function() {
  return Object.keys(OB.MobileApp.model.get('externalBpIntegration')).length
    ? true
    : false;
};

OB.UTIL.hideCloseButton = function() {
  return (
    OB.UTIL.externalBp &&
    OB.MobileApp.model.get('externalBpIntegration').avoidCloseDetaileditPopup
  );
};

OB.UTIL.getCrmCleanFilterEachSearch = function() {
  return (
    OB.UTIL.externalBp() &&
    OB.MobileApp.model.get('externalBpIntegration').clearFilterEachSearch
  );
};

OB.UTIL.getCrmAdvancedFilterTitle = function() {
  return OB.MobileApp.model.get('externalBpIntegration').advancedFilterTitle
    ? OB.MobileApp.model.get('externalBpIntegration')
        .advancedFilterTitle$_identifier
    : null;
};

OB.UTIL.getCrmEditBpTitle = function() {
  return OB.MobileApp.model.get('externalBpIntegration').editBpTitle
    ? OB.MobileApp.model.get('externalBpIntegration').editBpTitle$_identifier
    : null;
};

OB.UTIL.getCrmSearchResultTitle = function() {
  return OB.MobileApp.model.get('externalBpIntegration').searchResultTitle
    ? OB.MobileApp.model.get('externalBpIntegration')
        .searchResultTitle$_identifier
    : null;
};

OB.UTIL.getCrmViewBpDetailTitle = function() {
  return OB.MobileApp.model.get('externalBpIntegration').viewBpTitle
    ? OB.MobileApp.model.get('externalBpIntegration').viewBpTitle$_identifier
    : null;
};

OB.UTIL.crmLocalReference = function() {
  return (
    OB.UTIL.externalBp() &&
    OB.MobileApp.model.get('externalBpIntegration').cRMType ===
      'Local_Reference'
  );
};

OB.UTIL.crmHideSimpleSearch = function() {
  return OB.MobileApp.model.get('externalBpIntegration').hideSimpleSearch;
};

OB.UTIL.crmShowAdvancedSearch = function() {
  return OB.MobileApp.model.get('externalBpIntegration').showAdvancedFilter;
};

// Returns the popup name of the modalcustomer
OB.UTIL.modalCustomer = function() {
  return OB.UTIL.externalBp()
    ? 'modalExternalBusinessPartner'
    : 'modalcustomer';
};

OB.UTIL.modalCustomerView = function() {
  return OB.UTIL.externalBp()
    ? 'modalExternalBusinessPartnerViewEdit'
    : 'customerView';
};

OB.UTIL.filterColumn = function(fullFlt) {
  if (
    OB.UTIL.externalBp() &&
    fullFlt.column === 'businessPartner' &&
    !OB.UTIL.crmLocalReference()
  ) {
    return 'externalBusinessPartnerReference';
  }
  return fullFlt.name;
};

OB.Model.ExternalBpIntegration = OB.Data.ExtensibleModel.extend({});

OB.UTIL.getBpById = async function(bpId) {
  return new Promise((resolve, reject) => {
    OB.Dal.get(
      OB.Model.BusinessPartner,
      bpId,
      function(bp) {
        resolve(bp);
      },
      function(noData, error) {
        reject(error);
      }
    );
  });
};

OB.UTIL.searchBp = async function(filters) {
  return new Promise((resolve, reject) => {
    var execution = OB.UTIL.ProcessController.start('searchCustomer');

    function errorCallback(tx, error) {
      reject(error);
    }

    function successCallbackBPs(dataBps) {
      let bps = [];
      bps = dataBps.models.map(
        bp => new OB.App.Class.ExternalBusinessPartner(bp.toJSON())
      );

      resolve(bps);
    }

    var criteria = {
      _orderByClause: ''
    };
    criteria.remoteFilters = [];
    _.each(filters, function(flt) {
      var column = _.find(OB.Model.BPartnerFilter.getProperties(), function(
        col
      ) {
        return col.column === flt.column;
      });
      if (column) {
        if (column.hqlFilter) {
          criteria.remoteFilters.push({
            value: flt.hqlFilter,
            columns: [column.name],
            operator: OB.Dal.FILTER,
            params: [flt.value],
            location: column.location
          });
        } else {
          var operator = column.operator
            ? column.operator
            : OB.MobileApp.model.hasPermission(
                'OBPOS_remote.customer_usesContains',
                true
              )
            ? OB.Dal.CONTAINS
            : OB.Dal.STARTSWITH;
          criteria.remoteFilters.push({
            columns: [column.name],
            operator: operator,
            value: flt.value,
            location: column.location
          });
        }
      }
    });
    if (OB.MobileApp.model.hasPermission('OBPOS_customerLimit', true)) {
      criteria._limit = OB.DEC.abs(
        OB.MobileApp.model.hasPermission('OBPOS_customerLimit', true)
      );
    }

    criteria._orderByProperties = [
      {
        property: 'bpName',
        sorting: 'asc'
      }
    ];

    OB.Dal.find(
      OB.Model.BPartnerFilter,
      criteria,
      successCallbackBPs,
      errorCallback,
      this
    );

    OB.UTIL.ProcessController.finish('searchCustomer', execution);
    return true;
  });
};
