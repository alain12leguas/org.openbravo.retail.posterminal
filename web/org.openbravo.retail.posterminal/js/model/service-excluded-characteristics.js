/*
 ************************************************************************************
 * Copyright (C) 2021 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

(function() {
  var ServiceExcludedCharacteristics = OB.Data.ExtensibleModel.extend({
    modelName: 'ServiceExcludedCharacteristics',
    tableName: 'm_service_excluded_char',
    entityName: 'ServiceExcludedCharacteristics',
    source:
      'org.openbravo.retail.posterminal.master.ServiceExcludedCharacteristics',
    dataLimit: 100,
    includeTerminalDate: true,
    remote: 'OBPOS_remote.product',
    indexDBModel: OB.App.MasterdataModels.ServiceExcludedCharacteristics.getName(),
    legacyModel: true
  });

  ServiceExcludedCharacteristics.addProperties([
    {
      name: 'id',
      column: 'm_service_excluded_char_id',
      primaryKey: true,
      type: 'TEXT'
    },
    {
      name: 'service',
      column: 'm_product_id',
      type: 'TEXT'
    },
    {
      name: 'relatedCharacteristic',
      column: 'm_characteristic_id',
      type: 'TEXT'
    },
    {
      name: 'relatedCharacteristicValue',
      column: 'm_ch_value_id',
      type: 'TEXT'
    }
  ]);

  ServiceExcludedCharacteristics.addIndex([
    {
      name: 'service_idx',
      columns: [
        {
          name: 'm_product_id',
          sort: 'asc'
        }
      ]
    },
    {
      name: 'm_ch_vl_idx',
      columns: [
        {
          name: 'm_ch_value_id',
          sort: 'desc'
        }
      ]
    }
  ]);

  OB.Data.Registry.registerModel(ServiceExcludedCharacteristics);
})();
