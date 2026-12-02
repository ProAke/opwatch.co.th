import { getConfig } from './config'
import { hasShopeeOfficialProductLink } from './shopee'

export function isShopeeOnlyCatalogEnabled(): boolean {
  return getConfig().site.shopeeOnlyCatalog !== false
}

export function isStorefrontProductVisible(
  product: Record<string, any>,
  shopeeOnly = isShopeeOnlyCatalogEnabled()
): boolean {
  return product.status === 'active' && (!shopeeOnly || hasShopeeOfficialProductLink(product))
}
