import { ensureCatalogReady } from '../../utils/seed'
import { isShopeeOnlyCatalogEnabled, isStorefrontProductVisible } from '../../utils/catalog-visibility'

export default defineEventHandler(async (event) => {
  const q = getQuery(event)
  const shopeeOnlyCatalog = isShopeeOnlyCatalogEnabled()
  const store = useStore()
  await ensureCatalogReady(store)

  const [allPages, allProducts] = await Promise.all([
    store.find('pages', { orderBy: 'sortOrder', orderDir: 'asc' }),
    shopeeOnlyCatalog ? store.find('products', { where: { status: 'active' } }) : Promise.resolve([])
  ])
  const visibleProductIds = new Set(
    allProducts.filter((p) => isStorefrontProductVisible(p, shopeeOnlyCatalog)).map((p) => Number(p.id))
  )

  let items = allPages.filter((p) => {
    if (p.status === 'draft') return false
    if (!shopeeOnlyCatalog || !Array.isArray(p.productIds) || !p.productIds.length) return true
    return p.productIds.every((id: any) => visibleProductIds.has(Number(id)))
  })

  if (q.pageType) {
    const types = String(q.pageType).split(',').map((t) => t.trim())
    items = items.filter((p) => types.includes(String(p.pageType || '')))
  }
  if (q.brandSlug) {
    const b = String(q.brandSlug).trim().toLowerCase()
    items = items.filter((p) => String(p.brandSlug || '').toLowerCase() === b)
  }
  if (q.routePath) {
    const rp = String(q.routePath).trim()
    items = items.filter((p) => String(p.routePath || '') === rp)
  }
  if (q.parentId !== undefined) {
    const pid = q.parentId === 'null' || q.parentId === '' ? null : Number(q.parentId)
    items = items.filter((p) => (p.parentId ? Number(p.parentId) : null) === pid)
  }

  const withContent = q.includeContent === '1'
  return {
    items: items.map((row) => {
      const publicRow = shopeeOnlyCatalog && Array.isArray(row.productIds)
        ? { ...row, productIds: row.productIds.filter((id: any) => visibleProductIds.has(Number(id))) }
        : row
      if (withContent) return publicRow
      const { contentTh: _ct, contentEn: _ce, ...meta } = publicRow
      return meta
    })
  }
})
