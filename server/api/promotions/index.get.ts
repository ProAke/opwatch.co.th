import { ensureCatalogReady } from '../../utils/seed'
import { hasShopeeOfficialProductLink } from '../../utils/shopee'

export default defineEventHandler(async (event) => {
  const cfg = getConfig()
  const shopeeOnlyCatalog = cfg.site?.shopeeOnlyCatalog !== false
  const store = useStore()
  await ensureCatalogReady(store)

  const [rawPromos, rawCoupons, allBrands, allCats, activeProducts] = await Promise.all([
    store.find('promotions', { orderBy: 'sortOrder', orderDir: 'asc' }),
    store.find('coupons', { orderBy: 'id', orderDir: 'asc' }),
    store.all('brands'),
    store.all('categories'),
    shopeeOnlyCatalog
      ? store.find('products', { where: { status: 'active' }, orderBy: 'sortOrder', orderDir: 'asc' })
      : Promise.resolve([])
  ])
  const visibleProductIds = new Set(
    activeProducts.filter((p) => hasShopeeOfficialProductLink(p)).map((p) => Number(p.id))
  )

  const brandById = new Map(allBrands.map((b) => [Number(b.id), b]))
  const catById = new Map(allCats.map((c) => [Number(c.id), c]))

  const normalizePromo = (p: Record<string, any>): Record<string, any> => ({
    ...p,
    bannerImage: p.bannerImage || p.banner || '/images/logos/opwatch-logo-color.png',
    banner: p.banner || p.bannerImage || '/images/logos/opwatch-logo-color.png',
    targetUrl: p.targetUrl || p.link || '/promotions',
    link: p.link || p.targetUrl || '/promotions',
    badgeText: p.badgeText || p.badge || '',
    badge: p.badge || p.badgeText || '',
    ctaTh: p.ctaTh || p.discountLabel || 'รับสิทธิ์โปรโมชั่น'
  })

  const promotions: Record<string, any>[] = rawPromos
    .filter((p) => {
      if (p.active === false || Number(p.active) === 0) return false
      if (!shopeeOnlyCatalog) return true
      const ids = Array.isArray(p.productIds) ? p.productIds.map(Number) : []
      return !ids.length || ids.every((id) => visibleProductIds.has(id))
    })
    .map((p) => {
      const promo = normalizePromo(p)
      if (!shopeeOnlyCatalog || !Array.isArray(promo.productIds)) return promo
      return {
        ...promo,
        productIds: promo.productIds.map(Number).filter((id: number) => visibleProductIds.has(id))
      }
    })
  const coupons = rawCoupons.filter((c) => c.active !== false).map((c) => ({
    ...c,
    isGiftCard: Boolean(c.isGiftCard || c.type === 'giftcard')
  }))

  const homePromo = promotions.find((p) => p.showOnHome === true) || promotions[0] || null
  let homeProducts: any[] = []
  let homeColumns: 3 | 4 | 6 = ([3, 4, 6].includes(Number(homePromo?.homeColumns))
    ? Number(homePromo?.homeColumns)
    : [3, 4, 6].includes(Number(cfg.site?.promoHomeColumns))
      ? Number(cfg.site?.promoHomeColumns)
      : 4) as 3 | 4 | 6

  if (homePromo && cfg.site?.promoHomeEnabled !== false) {
    const ids = Array.isArray(homePromo.productIds)
      ? homePromo.productIds.map((n: any) => Number(n)).filter((n: number) => n > 0)
      : []

    let selected: Record<string, any>[] = []
    if (ids.length) {
      const found = await store.find('products', { in: { id: ids } })
      const byId = new Map(found.map((p) => [Number(p.id), p]))
      selected = ids
        .map((id: number) => byId.get(id))
        .filter((p: any) => Boolean(p && p.status === 'active')) as Record<string, any>[]
    }

    if (shopeeOnlyCatalog) {
      selected = selected.filter((p) => hasShopeeOfficialProductLink(p))
    }

    if (!selected.length) {
      const allActive = shopeeOnlyCatalog
        ? activeProducts
        : await store.find('products', {
            where: { status: 'active' },
            orderBy: 'sortOrder',
            orderDir: 'asc',
            limit: 24
          })
      const visibleActive = shopeeOnlyCatalog
        ? allActive.filter((p) => hasShopeeOfficialProductLink(p))
        : allActive
      const onSale = visibleActive.filter((p) => Number(p.originalPrice || 0) > Number(p.price || 0))
      selected = (onSale.length >= 6 ? onSale : visibleActive).slice(0, Number(cfg.site?.promoHomeLimit || 8))
    }

    if (shopeeOnlyCatalog || selected.some((p) => hasShopeeOfficialProductLink(p))) {
      const seen = new Set<string>()
      selected = selected.filter((p) => {
        const itemId = String(p.shopeeItemId || '').trim()
        if (!itemId) return !shopeeOnlyCatalog
        if (seen.has(itemId)) return false
        seen.add(itemId)
        return true
      })
    }

    homeProducts = selected.map((p) => {
      const brandObj = p.brandId ? brandById.get(Number(p.brandId)) || null : null
      const catObj = p.categoryId ? catById.get(Number(p.categoryId)) || null : null
      const original = Number(p.originalPrice ?? p.priceCompare ?? 0)
      const price = Number(p.price || 0)
      const discountPercent = original > price ? Math.round(((original - price) / original) * 1000) / 10 : 0
      return {
        ...p,
        badges: Array.isArray(p.badges) ? p.badges : [],
        shopeeLinked: hasShopeeOfficialProductLink(p),
        brand: brandObj,
        brandName: brandObj?.name || p.brand || 'Opwatch',
        brandSlug: brandObj?.slug || null,
        categorySlug: catObj?.slug || null,
        categoryName: catObj?.nameTh || catObj?.name || null,
        discountPercent
      }
    })
  }

  const q = getQuery(event)
  const homeOnly = String(q.home || '') === '1' || String(q.home || '') === 'true'
  const filteredPromos = homeOnly
    ? (promotions.filter((p) => p.showOnHome === true).length ? promotions.filter((p) => p.showOnHome === true) : promotions.slice(0, 2))
    : promotions

  return {
    items: filteredPromos,
    promotions: filteredPromos,
    coupons,
    promoProducts: homeProducts,
    promoHomeColumns: homeColumns,
    promoHomeEnabled: cfg.site?.promoHomeEnabled !== false,
    home: cfg.site?.promoHomeEnabled === false
      ? null
      : {
          promotion: homePromo,
          columns: homeColumns,
          products: homeProducts
        }
  }
})
