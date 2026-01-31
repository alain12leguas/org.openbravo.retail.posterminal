/*
 ************************************************************************************
 * Copyright (C) 2021 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

(function RegionDefinition() {
  class Region extends OB.App.Class.MasterdataModel {
    constructor() {
      super();
      this.indices = [
        new OB.App.Class.Index({
          name: 'region_identifier_idx',
          properties: [{ property: '_identifier' }]
        }),
        new OB.App.Class.Index({
          name: 'region_bycountry_idx',
          properties: [{ property: 'countryId' }]
        })
      ];
    }
  }
  OB.App.MasterdataController.registerModel(Region);
})();
