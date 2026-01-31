package org.openbravo.retail.posterminal.master;

import java.util.ArrayList;
import java.util.List;

import org.openbravo.client.kernel.ComponentProvider.Qualifier;
import org.openbravo.dal.core.OBContext;
import org.openbravo.mobile.core.model.HQLProperty;
import org.openbravo.mobile.core.model.ModelExtension;

@Qualifier(BPCategory.bpcategoryPropertyExtension)
public class BPCategoryProperties extends ModelExtension {

  @Override
  public List<HQLProperty> getHQLProperties(Object params) {
    ArrayList<HQLProperty> list = new ArrayList<HQLProperty>() {
      private static final long serialVersionUID = 1L;
      {

        String trlName = "bpcat.name";
        if (OBContext.hasTranslationInstalled()) {
          trlName = "coalesce((select bpcattrl.name from BusinessPartnerCategoryTrl AS bpcattrl where bpcattrl.language='"
              + OBContext.getOBContext().getLanguage().getLanguage()
              + "'  and bpcattrl.businessPartnerCategory=bpcat), bpcat.name)";
        }

        add(new HQLProperty("bpcat.id", "id"));
        add(new HQLProperty("bpcat.searchKey", "searchKey"));
        add(new HQLProperty(trlName, "name"));
        add(new HQLProperty(trlName, "_identifier"));
        add(new HQLProperty("bpcat.active", "active"));
      }
    };
    return list;
  }

}
