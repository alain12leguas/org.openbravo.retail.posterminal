/*
 ************************************************************************************
 * Copyright (C) 2022 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

package org.openbravo.retail.posterminal.master;

import java.util.Arrays;
import java.util.List;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.openbravo.client.kernel.ComponentProvider.Qualifier;
import org.openbravo.mobile.core.model.HQLProperty;
import org.openbravo.mobile.core.model.ModelExtension;

@Qualifier(DiscountFilterOrganization.discFilterOrganizationPropertyExtension)
public class DiscountFilterOrganizationProperties extends ModelExtension {

  public static final Logger log = LogManager.getLogger();

  @Override
  public List<HQLProperty> getHQLProperties(Object params) {
    return Arrays.asList(//
        new HQLProperty("pao.id", "id"), //
        new HQLProperty("pao.priceAdjustment.id", "priceAdjustment"), //
        new HQLProperty("pao.organization.id", "organization"), //
        new HQLProperty("pao.startingDate", "startingDate"), //
        new HQLProperty("pao.endingDate", "endingDate"), //
        new HQLProperty(
            "(case when pao.active = 'Y' and pao.priceAdjustment.active = 'Y' then true else false end)",
            "active"));
  }
}
