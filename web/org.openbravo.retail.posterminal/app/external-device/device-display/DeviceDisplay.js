/* eslint-disable class-methods-use-this */
/*
 ************************************************************************************
 * Copyright (C) 2024 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/**
 * Generic implementation for external implementations for the display
 */
(function DevicePrinterDefinition() {
  OB.App.Class.DeviceDisplay = class DeviceDisplay {
    async doProcess() {
      throw new Error('DOMException: Invalid DeviceDisplay');
    }
  };

  /**
   * Functionality in charge of obtaining the configured display controller for the received terminal.
   * @param {*} terminal - the terminal configuration to be checked
   * @returns display controller to be used on that terminal
   */
  OB.UTIL.getDeviceDisplay = terminal => {
    const displayTypeInfo =
      OB.DISPLAYTYPES && OB.DISPLAYTYPES[terminal.displaytype];
    return displayTypeInfo ? new displayTypeInfo.ClassConstructor() : null;
  };
})();
