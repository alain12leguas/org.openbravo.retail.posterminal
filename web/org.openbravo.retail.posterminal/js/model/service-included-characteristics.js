/*
 ************************************************************************************
 * Copyright (C) 2021 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

(function() {
  var ServiceIncludedCharacteristics = OB.Data.ExtensibleModel.extend({
    modelName: 'ServiceIncludedCharacteristics',
    tableName: 'm_service_included_char',
    entityName: 'ServiceIncludedCharacteristics',
    source:
      'org.openbravo.retail.posterminal.master.ServiceIncludedCharacteristics',
    dataLimit: 100,
    includeTerminalDate: true,
    remote: 'OBPOS_remote.product',
    indexDBModel: OB.App.MasterdataModels.ServiceIncludedCharacteristics.getName(),
    legacyModel: true
  });

  ServiceIncludedCharacteristics.addProperties([
    {
      name: 'id',
      column: 'm_service_included_char_id',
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

  ServiceIncludedCharacteristics.addIndex([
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

  OB.Data.Registry.registerModel(ServiceIncludedCharacteristics);
})();
