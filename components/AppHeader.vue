<script setup lang="ts">
const { t, locale } = useI18n()
const localePath = useLocalePath()
const { count: cartCount, drawerOpen } = useCart()
const { customer, isAuthenticated } = useAuth()
const router = useRouter()
const route = useRoute()

const mobileOpen = ref(false)
const mobileServicesOpen = ref(true)
const mobilePressOpen = ref(false)
const collectionsOpen = ref(false)
const servicesOpen = ref(false)
const pressOpen = ref(false)
const searchOpen = ref(false)
const searchQuery = ref('')
const scrolled = ref(false)

if (import.meta.client) {
  const onScroll = () => { scrolled.value = window.scrollY > 40 }
  onMounted(() => {
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
  })
  onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
}

const isHeroPage = computed(() => {
  const p = route.path.replace(/^\/en(\/|$)/, '/').replace(/\/+$/, '') || '/'
  return p === '/' || p === '/about' || p === '/news' || p === '/press' || p === '/contact' || p === '/products' || p.startsWith('/brands/')
})

const isServicesRoute = computed(() => {
  const p = route.path.replace(/^\/en(\/|$)/, '/').replace(/\/+$/, '') || '/'
  return p === '/services' || p === '/branches' || p === '/warranty' || p === '/track'
})

const isPressRoute = computed(() => {
  const p = route.path.replace(/^\/en(\/|$)/, '/').replace(/\/+$/, '') || '/'
  return p === '/press' || p === '/news' || p === '/reviews' || p === '/articles'
})

/* When scrolled or on inner white pages, header uses olympianus.com #ffffff header_color */
const isLightBar = computed(() => scrolled.value || !isHeroPage.value || collectionsOpen.value || servicesOpen.value || pressOpen.value || searchOpen.value || mobileOpen.value)

function submitSearch() {
  const q = searchQuery.value.trim()
  searchOpen.value = false
  mobileOpen.value = false
  collectionsOpen.value = false
  servicesOpen.value = false
  pressOpen.value = false
  router.push({ path: localePath('/products'), query: q ? { q } : {} })
}

const serviceSubItems = computed(() => [
  {
    key: 'services-branches',
    to: '/services',
    title: locale.value === 'th' ? 'Services & Branches · สิทธิพิเศษ & สาขา' : 'Services & Branches',
    desc: locale.value === 'th' ? 'ศูนย์บริการมาตรฐาน & เคาน์เตอร์สาขาทั่วประเทศไทย' : 'Authorized Service Centers & Boutiques Across Thailand'
  },
  {
    key: 'warranty-repair',
    to: '/warranty',
    title: locale.value === 'th' ? 'Warranty & Repair · แจ้งซ่อม & รับประกัน' : 'Warranty & Repair',
    desc: locale.value === 'th' ? 'ลงทะเบียน E-Warranty ออนไลน์ & ติดตามสถานะงานซ่อม' : 'Online E-Warranty Registration & Watch Repair Tracking'
  },
  {
    key: 'track-order',
    to: '/track',
    title: locale.value === 'th' ? 'Track Order · ติดตามคำสั่งซื้อ' : 'Track Order',
    desc: locale.value === 'th' ? 'เช็คสถานะคำสั่งซื้อ & หมายเลขพัสดุจัดส่งแบบเรียลไทม์' : 'Real-Time Order Confirmation & Courier Tracking'
  }
])

const brandHouses = computed(() => [
  { slug: 'olympianus', name: 'Olym Pianus', logo: '/images/logos/olym-pianus.jpg', tag: locale.value === 'th' ? 'เครื่องญี่ปุ่น · กระจกแซฟไฟร์' : 'Japanese Movement · Sapphire' },
  { slug: 'olympia-star', name: 'Olympia Star', logo: '/images/logos/olympia-star.jpg', tag: locale.value === 'th' ? 'เครื่องสวิส · กระจกแซฟไฟร์' : 'Swiss Movement · Sapphire' },
  { slug: 'ogival', name: 'Ogival', logo: '/images/logos/ogival.jpg', tag: locale.value === 'th' ? 'สวิสลักชัวรีตั้งแต่ปี 1903' : 'Swiss Luxury Since 1903' }
])

const collectionTypes = computed(() => [
  { slug: 'men-watches', label: locale.value === 'th' ? 'บุรุษ' : 'Men' },
  { slug: 'women-watches', label: locale.value === 'th' ? 'สุภาพสตรี' : 'Ladies' },
  { slug: 'sport-watches', label: locale.value === 'th' ? 'สปอร์ต & ไดเวอร์' : 'Sport & Diver' },
  { slug: 'classic-watches', label: locale.value === 'th' ? 'คลาสสิก & เดรส' : 'Classic & Dress' },
  { slug: 'couple-watches', label: locale.value === 'th' ? 'คู่รัก' : 'Couple' },
  { slug: 'men-jewelry', label: locale.value === 'th' ? 'จิวเวลรี่บุรุษ' : 'Men’s Jewelry' },
  { slug: 'women-jewelry', label: locale.value === 'th' ? 'จิวเวลรี่สุภาพสตรี' : 'Ladies’ Jewelry' }
])

const brandCollectionGroups = computed(() => brandHouses.value.map((brand) => ({
  ...brand,
  featured: brand.slug === 'olympianus',
  allTo: {
    path: localePath('/products'),
    query: { brand: brand.slug, sort: 'shopee' }
  },
  shopeeTo: {
    path: localePath('/products'),
    query: { brand: brand.slug, source: 'shopee', sort: 'shopee' }
  },
  categories: collectionTypes.value.map((type) => ({
    ...type,
    to: {
      path: localePath('/products'),
      query: { brand: brand.slug, category: type.slug, sort: 'shopee' }
    }
  }))
})))

const pressSubItems = computed(() => [
  {
    key: 'news',
    path: '/news',
    query: undefined,
    title: 'News',
    desc: locale.value === 'th' ? 'ข่าวสารและประกาศล่าสุดจาก OPWatch' : 'Latest OPWatch news and announcements'
  },
  {
    key: 'reviews',
    path: '/reviews',
    query: { type: 'reviews' },
    title: locale.value === 'th' ? 'รีวิวสินค้า' : 'Product Reviews',
    desc: locale.value === 'th' ? 'รีวิวเรือนเวลาจากการใช้งานและการทดสอบ' : 'Hands-on timepiece reviews and testing'
  },
  {
    key: 'articles',
    path: '/reviews',
    query: { type: 'articles' },
    title: locale.value === 'th' ? 'บทความ' : 'Articles',
    desc: locale.value === 'th' ? 'คู่มือเลือกซื้อ เปรียบเทียบกลไก และการดูแลนาฬิกา' : 'Buying guides, movement comparisons, and watch care'
  }
])

watch(() => route.fullPath, () => {
  mobileOpen.value = false
  collectionsOpen.value = false
  servicesOpen.value = false
  pressOpen.value = false
  searchOpen.value = false
})
</script>

<template>
  <header
    class="op-hdr"
    :class="{
      'is-transparent': !isLightBar,
      'is-light': isLightBar
    }"
    @mouseleave="collectionsOpen = false; servicesOpen = false; pressOpen = false"
  >
    <div class="container op-hdr__row">
      <button
        type="button"
        class="op-hdr__menu-trigger"
        :aria-expanded="mobileOpen"
        aria-controls="op-mobile-menu"
        :aria-label="locale === 'th' ? 'เปิดเมนูหลัก' : 'Open main menu'"
        @click="mobileOpen = !mobileOpen; searchOpen = false"
      >
        <span class="op-hdr__menu-icon" aria-hidden="true"><i /><i /><i /></span>
        <span class="op-hdr__menu-label">{{ locale === 'th' ? 'เมนู' : 'Menu' }}</span>
      </button>

      <!-- Left: Primary navigation -->
      <nav class="op-hdr__nav" aria-label="Primary">
        <NuxtLink
          :to="localePath('/about')"
          class="op-hdr__link"
          @mouseenter="collectionsOpen = false; servicesOpen = false; pressOpen = false"
        >
          {{ locale === 'th' ? 'About' : 'About' }}
        </NuxtLink>

        <div
          class="op-hdr__dropdown-wrap"
          @mouseenter="collectionsOpen = true; servicesOpen = false; pressOpen = false"
        >
          <NuxtLink
            :to="localePath('/products')"
            class="op-hdr__link op-hdr__link--has-sub"
            :class="{ 'router-link-active': route.path.includes('/products') || route.path.includes('/brands/') }"
          >
            {{ locale === 'th' ? 'Collections' : 'Collections' }}
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </NuxtLink>
        </div>

        <NuxtLink
          :to="localePath('/promotions')"
          class="op-hdr__link op-hdr__link--promo"
          @mouseenter="collectionsOpen = false; servicesOpen = false; pressOpen = false"
        >
          {{ locale === 'th' ? 'โปรโมชั่น' : 'Promotions' }}
        </NuxtLink>

        <!-- Services Sub-Menu: Services & Branches · Warranty & Repair · Track Order -->
        <div
          class="op-hdr__dropdown-wrap op-hdr__dropdown-wrap--services"
          @mouseenter="servicesOpen = true; collectionsOpen = false; pressOpen = false"
          @mouseleave="servicesOpen = false"
        >
          <NuxtLink
            :to="localePath('/services')"
            class="op-hdr__link op-hdr__link--has-sub"
            :class="{ 'router-link-active': isServicesRoute || servicesOpen }"
            :aria-expanded="servicesOpen"
          >
            {{ locale === 'th' ? 'Services' : 'Services' }}
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              class="op-hdr__chev"
              :class="{ 'is-open': servicesOpen }"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </NuxtLink>

          <Transition name="fade-drop">
            <div
              v-if="servicesOpen"
              class="op-svc-dropdown"
              role="menu"
              aria-label="Services Sub-Menu"
            >
              <p class="op-svc-dropdown__eyebrow">
                {{ locale === 'th' ? 'OPWATCH SERVICES · บริการหลังการขาย' : 'AUTHORIZED CLIENT SERVICES' }}
              </p>
              <NuxtLink
                v-for="item in serviceSubItems"
                :key="item.key"
                :to="localePath(item.to)"
                class="op-svc-dropdown__item"
                role="menuitem"
                @click="servicesOpen = false"
              >
                <div class="op-svc-dropdown__text">
                  <strong>{{ item.title }}</strong>
                  <span>{{ item.desc }}</span>
                </div>
                <span class="op-svc-dropdown__arrow">→</span>
              </NuxtLink>
            </div>
          </Transition>
        </div>

        <!-- Press Sub-Menu: News first, then product reviews, then articles -->
        <div
          class="op-hdr__dropdown-wrap op-hdr__dropdown-wrap--press"
          @mouseenter="pressOpen = true; collectionsOpen = false; servicesOpen = false"
          @mouseleave="pressOpen = false"
        >
          <NuxtLink
            :to="localePath('/press')"
            class="op-hdr__link op-hdr__link--has-sub"
            :class="{ 'router-link-active': isPressRoute || pressOpen }"
            :aria-expanded="pressOpen"
          >
            Press
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              class="op-hdr__chev"
              :class="{ 'is-open': pressOpen }"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </NuxtLink>

          <Transition name="fade-drop">
            <div v-if="pressOpen" class="op-press-dropdown" role="menu" aria-label="Press">
              <p class="op-svc-dropdown__eyebrow">{{ locale === 'th' ? 'OPWATCH PRESS · ข่าวสารและเรื่องราว' : 'OPWATCH PRESS · STORIES & JOURNAL' }}</p>
              <NuxtLink
                v-for="item in pressSubItems"
                :key="item.key"
                :to="item.query ? { path: localePath(item.path), query: item.query } : localePath(item.path)"
                class="op-svc-dropdown__item"
                role="menuitem"
                @click="pressOpen = false"
              >
                <div class="op-svc-dropdown__text">
                  <strong>{{ item.title }}</strong>
                  <span>{{ item.desc }}</span>
                </div>
                <span class="op-svc-dropdown__arrow">→</span>
              </NuxtLink>
            </div>
          </Transition>
        </div>

        <NuxtLink
          :to="localePath('/contact')"
          class="op-hdr__link"
          @mouseenter="collectionsOpen = false; servicesOpen = false; pressOpen = false"
        >
          {{ locale === 'th' ? 'Contact' : 'Contact' }}
        </NuxtLink>
      </nav>

      <!-- Center: Official OPWatch logo -->
      <NuxtLink :to="localePath('/')" class="op-hdr__logo" aria-label="Olym Pianus · Opwatch Home">
        <OpCrest size="sm" :theme="isLightBar ? 'light' : 'dark'" sublabel="OPWATCH BOUTIQUE" />
      </NuxtLink>

      <!-- Right: Search + Locale + Account + Shopping Bag -->
      <div class="op-hdr__actions">
        <button
          type="button"
          class="op-hdr__icon"
          :aria-label="t('common.search')"
          @click="searchOpen = !searchOpen; mobileOpen = false"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="11" cy="11" r="7.5" />
            <path d="m20 20-3.6-3.6" stroke-linecap="round" />
          </svg>
        </button>

        <LocaleSwitch :light-surface="isLightBar" class="hide-xs" />

        <NuxtLink
          :to="localePath(isAuthenticated ? '/account' : '/account/login')"
          class="op-hdr__icon hide-xs"
          :title="isAuthenticated ? customer?.name : t('nav.login')"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="12" cy="8" r="4" />
            <path d="M4.5 20.5c1.8-3.8 4.4-5.5 7.5-5.5s5.7 1.7 7.5 5.5" stroke-linecap="round" />
          </svg>
        </NuxtLink>

        <button
          type="button"
          class="op-hdr__icon op-hdr__cart"
          :aria-label="t('nav.cart')"
          @click="drawerOpen = true"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M5 8h14l-1.2 12.5H6.2L5 8Z" stroke-linejoin="round" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" stroke-linecap="round" />
          </svg>
          <span v-if="cartCount > 0" class="op-hdr__badge">{{ cartCount }}</span>
        </button>
      </div>
    </div>

    <!-- Collections Mega-Menu: brand first, then product types within each brand -->
    <Transition name="fade-drop">
      <div v-if="collectionsOpen" class="op-mega" @mouseenter="collectionsOpen = true" @mouseleave="collectionsOpen = false">
        <div class="container op-mega__grid">
          <div class="op-mega__collection-groups">
            <p class="op-mega__eyebrow">{{ locale === 'th' ? 'เลือกแบรนด์ก่อน แล้วเลือกประเภทสินค้า' : 'CHOOSE A BRAND, THEN EXPLORE ITS COLLECTIONS' }}</p>
            <div class="op-mega__brand-grid">
              <section
                v-for="brand in brandCollectionGroups"
                :key="brand.slug"
                class="op-mega__brand-group"
                :class="{ 'is-featured': brand.featured }"
              >
                <NuxtLink :to="brand.allTo" class="op-mega__brand-head">
                  <img :src="brand.logo" :alt="brand.name" class="op-mega__brand-logo" loading="lazy" />
                  <span>
                    <strong>{{ brand.name }}</strong>
                    <small>{{ brand.tag }}</small>
                  </span>
                </NuxtLink>
                <NuxtLink v-if="brand.featured" :to="brand.shopeeTo" class="op-mega__shopee-link">
                  🛍 {{ locale === 'th' ? 'สินค้า Olym Pianus จาก Shopee Official' : 'Olym Pianus on Shopee Official' }} <span>→</span>
                </NuxtLink>
                <div class="op-mega__type-list">
                  <NuxtLink v-for="type in brand.categories" :key="type.slug" :to="type.to">
                    {{ type.label }} <span>→</span>
                  </NuxtLink>
                </div>
              </section>
            </div>
          </div>

          <NuxtLink
            :to="{ path: localePath('/products'), query: { brand: 'olympianus', source: 'shopee', sort: 'shopee' } }"
            class="op-mega__visual"
          >
            <img src="/images/op/hero-diver-dark.jpg" alt="Olym Pianus Shopee Official Collection" />
            <div class="op-mega__visual-cap">
              <span>SHOPEE OFFICIAL · SHOP 232486539</span>
              <strong>{{ locale === 'th' ? 'Olym Pianus แนะนำจาก Shopee →' : 'Olym Pianus Shopee Picks →' }}</strong>
            </div>
          </NuxtLink>
        </div>
      </div>
    </Transition>

    <!-- Search Bar -->
    <Transition name="fade-drop">
      <div v-if="searchOpen" class="op-search">
        <form class="container op-search__form" @submit.prevent="submitSearch">
          <input
            v-model="searchQuery"
            type="search"
            class="op-search__input"
            :placeholder="locale === 'th' ? 'ค้นหารุ่นนาฬิกา รหัสสินค้า หรือแบรนด์...' : 'Search model reference, brand, or collection...'"
            autofocus
          />
          <button type="submit" class="btn btn--sm">{{ t('common.search') }}</button>
          <button type="button" class="op-search__close" aria-label="Close" @click="searchOpen = false">✕</button>
        </form>
      </div>
    </Transition>

    <!-- Mobile Navigation Drawer -->
    <Transition name="fade-drop">
      <div v-if="mobileOpen" id="op-mobile-menu" class="op-mobile">
        <div class="container stack gap-20">
          <div class="op-mobile__links">
            <NuxtLink :to="localePath('/about')">About</NuxtLink>
            <NuxtLink :to="localePath('/products')">Collections (All Watches)</NuxtLink>
            <template v-for="brand in brandCollectionGroups" :key="brand.slug">
              <NuxtLink :to="brand.allTo" class="op-mobile__sub">
                ✦ {{ brand.name }}{{ brand.featured ? (locale === 'th' ? ' · Shopee Official ก่อน' : ' · Shopee Official first') : '' }}
              </NuxtLink>
              <NuxtLink v-if="brand.featured" :to="brand.shopeeTo" class="op-mobile__sub op-mobile__sub--deep">
                🛍 {{ locale === 'th' ? 'สินค้า Olym Pianus จาก Shopee' : 'Olym Pianus Shopee Official' }}
              </NuxtLink>
              <NuxtLink
                v-for="type in brand.categories"
                :key="type.slug"
                :to="type.to"
                class="op-mobile__sub op-mobile__sub--deep"
              >
                — {{ type.label }}
              </NuxtLink>
            </template>
            <NuxtLink :to="localePath('/promotions')">{{ locale === 'th' ? 'โปรโมชั่น & คูปองส่วนลด' : 'Promotions & Vouchers' }}</NuxtLink>

            <!-- Mobile Services Collapsible Sub-Menu -->
            <button
              type="button"
              class="op-mobile__group-btn"
              :aria-expanded="mobileServicesOpen"
              @click="mobileServicesOpen = !mobileServicesOpen"
            >
              <span>Services</span>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                :class="{ 'is-open': mobileServicesOpen }"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            <template v-if="mobileServicesOpen">
              <NuxtLink
                v-for="item in serviceSubItems"
                :key="item.key"
                :to="localePath(item.to)"
                class="op-mobile__sub"
              >
                — {{ item.title }}
              </NuxtLink>
            </template>

            <button
              type="button"
              class="op-mobile__group-btn"
              :aria-expanded="mobilePressOpen"
              @click="mobilePressOpen = !mobilePressOpen"
            >
              <span>Press</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" :class="{ 'is-open': mobilePressOpen }">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            <template v-if="mobilePressOpen">
              <NuxtLink
                v-for="item in pressSubItems"
                :key="item.key"
                :to="item.query ? { path: localePath(item.path), query: item.query } : localePath(item.path)"
                class="op-mobile__sub"
              >
                — {{ item.title }}
              </NuxtLink>
            </template>
            <NuxtLink :to="localePath('/contact')">Contact</NuxtLink>
            <NuxtLink :to="localePath(isAuthenticated ? '/account' : '/account/login')">
              {{ isAuthenticated ? customer?.name : t('nav.login') }}
            </NuxtLink>
          </div>
          <div class="between pt-12">
            <LocaleSwitch :light-surface="true" />
            <NuxtLink :to="localePath('/office')" class="tiny muted">{{ t('nav.office') }}</NuxtLink>
          </div>
        </div>
      </div>
    </Transition>
  </header>
</template>

<style scoped>
.op-hdr {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 60;
  transition: background 0.35s var(--ease), border-color 0.35s var(--ease), box-shadow 0.35s var(--ease), color 0.3s var(--ease);
}

/* Over Hero Banner (olympianus.com av_header_transparency): crisp white text on transparent glass */
.op-hdr.is-transparent {
  background: linear-gradient(180deg, rgba(16, 18, 42, 0.56) 0%, rgba(16, 18, 42, 0.16) 68%, rgba(16, 18, 42, 0) 100%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  color: #ffffff;
}

/* Sticky / Scrolled / Inner Page Header (exact olympianus.com #ffffff header_color) */
.op-hdr.is-light {
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--sand);
  box-shadow: 0 6px 28px rgba(25, 26, 53, 0.06);
  color: var(--ink);
}

.op-hdr__row {
  height: var(--header-h);
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: clamp(12px, 1.8vw, 26px);
}
.op-hdr__logo {
  grid-column: 2;
  grid-row: 1;
  justify-self: center;
  display: inline-flex;
  align-items: center;
}
.op-hdr__nav {
  grid-column: 1;
  grid-row: 1;
  justify-self: start;
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: flex-start;
  gap: clamp(8px, 1vw, 15px);
  white-space: nowrap;
}
.op-hdr__dropdown-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.op-hdr__chev {
  transition: transform 0.22s ease;
}
.op-hdr__chev.is-open {
  transform: rotate(180deg);
}

/* Press Sub-Menu Dropdown */
.op-press-dropdown {
  position: absolute;
  top: calc(100% + 14px);
  left: -24px;
  width: 360px;
  background: #ffffff;
  border: 1px solid var(--line-strong);
  border-top: 2.5px solid var(--sapphire);
  padding: 18px 20px 14px;
  box-shadow: var(--shadow-lg);
  z-index: 60;
  color: var(--ink);
}
.op-press-dropdown::before {
  content: '';
  position: absolute;
  top: -18px;
  left: 0;
  right: 0;
  height: 18px;
}

/* Services Sub-Menu Dropdown */
.op-svc-dropdown {
  position: absolute;
  top: calc(100% + 14px);
  left: -24px;
  width: 360px;
  background: #ffffff;
  border: 1px solid var(--line-strong);
  border-top: 2.5px solid var(--sapphire);
  padding: 18px 20px 14px;
  box-shadow: var(--shadow-lg);
  z-index: 60;
  color: var(--ink);
}
.op-svc-dropdown::before {
  content: '';
  position: absolute;
  top: -18px;
  left: 0;
  right: 0;
  height: 18px;
}
.op-svc-dropdown__eyebrow {
  font-family: var(--font-roman);
  font-size: 9.5px;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--sapphire);
  margin: 0 0 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--sand);
}
.op-svc-dropdown__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 10px;
  border-bottom: 1px solid var(--sand);
  transition: background 0.2s, padding-left 0.2s;
}
.op-svc-dropdown__item:last-child {
  border-bottom: 0;
}
.op-svc-dropdown__item:hover {
  background: #f5f7fd;
  padding-left: 14px;
}
.op-svc-dropdown__text {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.op-svc-dropdown__text strong {
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.02em;
}
.op-svc-dropdown__item:hover .op-svc-dropdown__text strong {
  color: var(--sapphire);
}
.op-svc-dropdown__text span {
  font-size: 11.5px;
  color: var(--ink-muted);
  line-height: 1.4;
}
.op-svc-dropdown__arrow {
  font-size: 13px;
  color: var(--sapphire);
  opacity: 0.7;
  flex: none;
}
.op-hdr__link {
  font-family: var(--font-roman);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  padding-block: 10px;
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: color 0.25s;
}
.op-hdr.is-transparent .op-hdr__link {
  color: rgba(255, 255, 255, 0.92);
}
.op-hdr.is-transparent .op-hdr__link:hover,
.op-hdr.is-transparent .op-hdr__link.router-link-active {
  color: #ffffff;
}
.op-hdr.is-light .op-hdr__link {
  color: var(--ink-soft);
}
.op-hdr.is-light .op-hdr__link:hover {
  color: var(--sapphire-bright);
}
.op-hdr.is-light .op-hdr__link.router-link-active {
  color: var(--sapphire);
}

.op-hdr__link::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 3px;
  height: 1.5px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: center;
  transition: transform 0.3s var(--ease);
}
.op-hdr.is-light .op-hdr__link::after {
  background: var(--sapphire);
}
.op-hdr__link:hover::after,
.op-hdr__link.router-link-active::after {
  transform: scaleX(1);
}

.op-hdr__actions {
  grid-column: 3;
  grid-row: 1;
  justify-self: end;
  display: flex;
  align-items: center;
  gap: clamp(3px, 0.55vw, 9px);
  white-space: nowrap;
}
.op-hdr__menu-trigger {
  grid-column: 1;
  grid-row: 1;
  justify-self: start;
  display: none;
  align-items: center;
  gap: 11px;
  padding: 10px 0;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.op-hdr__menu-icon {
  display: inline-flex;
  width: 21px;
  flex-direction: column;
  gap: 5px;
}
.op-hdr__menu-icon i {
  display: block;
  width: 100%;
  height: 1.5px;
  background: currentColor;
  transition: transform 0.22s ease, width 0.22s ease;
}
.op-hdr__menu-icon i:nth-child(2) {
  width: 72%;
}
.op-hdr__menu-trigger:hover .op-hdr__menu-icon i:nth-child(2) {
  width: 100%;
}
.op-hdr__menu-label {
  font-family: var(--font-roman);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.2em;
  line-height: 1;
  text-transform: uppercase;
}
.op-hdr.is-light .op-hdr__menu-trigger:hover {
  color: var(--sapphire);
}
.op-hdr__icon {
  position: relative;
  width: 38px;
  height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 0;
  transition: color 0.2s, opacity 0.2s;
}
.op-hdr.is-transparent .op-hdr__icon { color: #ffffff; }
.op-hdr.is-light .op-hdr__icon { color: var(--ink); }
.op-hdr.is-light .op-hdr__icon:hover { color: var(--sapphire); }

.op-hdr__badge {
  position: absolute;
  top: 3px;
  right: 2px;
  min-width: 17px;
  height: 17px;
  padding-inline: 4px;
  border-radius: 999px;
  background: var(--sapphire);
  color: #ffffff;
  font-family: var(--font-sans);
  font-size: 10px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.op-hdr.is-transparent .op-hdr__badge {
  background: #ffffff;
  color: var(--sapphire);
}

/* Mega Dropdown (#ffffff luxury boutique surface) */
.op-mega {
  background: #ffffff;
  border-top: 1px solid var(--sand);
  border-bottom: 1px solid var(--line-strong);
  color: var(--ink);
  padding-block: 38px;
  box-shadow: var(--shadow-lg);
}
.op-mega__grid {
  display: grid;
  grid-template-columns: minmax(0, 2.2fr) minmax(230px, 0.85fr);
  gap: 34px;
  align-items: start;
}
.op-mega__brand-grid {
  display: grid;
  grid-template-columns: 1.18fr 1fr 1fr;
  gap: 12px;
}
.op-mega__brand-group {
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--sand);
  background: #ffffff;
}
.op-mega__brand-group.is-featured {
  border: 1.5px solid #ee4d2d;
  background: linear-gradient(180deg, #fff8f5 0%, #ffffff 45%);
  box-shadow: 0 8px 22px rgba(238, 77, 45, 0.08);
}
.op-mega__brand-head {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 46px;
  color: var(--ink);
}
.op-mega__brand-head .op-mega__brand-logo {
  width: 50px;
  height: 40px;
}
.op-mega__brand-head > span {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.op-mega__brand-head strong {
  font-family: var(--font-display);
  font-size: 16px;
  line-height: 1.2;
}
.op-mega__brand-head small {
  color: var(--ink-muted);
  font-size: 10px;
  line-height: 1.35;
}
.op-mega__shopee-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin: 8px 0 5px;
  padding: 7px 8px;
  border-radius: 7px;
  background: #fff0eb;
  color: #d84325;
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1.35;
}
.op-mega__type-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px 8px;
  margin-top: 9px;
}
.op-mega__type-list a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
  padding: 5px 1px;
  border-bottom: 1px solid #f0eef7;
  color: var(--ink-soft);
  font-size: 10.5px;
  line-height: 1.3;
}
.op-mega__type-list a:hover {
  color: var(--sapphire);
  border-color: var(--sapphire);
}
.op-mega__type-list a span {
  color: var(--sapphire);
  opacity: 0.6;
}
.op-mega__eyebrow {
  font-family: var(--font-roman);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.26em;
  text-transform: uppercase;
  color: var(--sapphire);
  margin-bottom: 16px;
}
.op-mega__links {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px 26px;
}
.op-mega__item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 11px 0;
  border-bottom: 1px solid var(--sand);
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 500;
  color: var(--ink);
  transition: color 0.2s, padding-left 0.2s, border-color 0.2s;
}
.op-mega__item:hover {
  color: var(--sapphire);
  border-bottom-color: var(--sapphire);
  padding-left: 6px;
}
.op-mega__arrow { font-size: 13px; color: var(--sapphire); opacity: 0.65; }
.op-mega__brands {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.op-mega__brand {
  padding: 9px 14px;
  background: #ffffff;
  border: 1px solid var(--sand);
  display: flex;
  align-items: center;
  gap: 14px;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.op-mega__brand:hover {
  border-color: var(--sapphire);
  box-shadow: 0 6px 16px rgba(29, 32, 136, 0.08);
}
.op-mega__brand-logo {
  width: 56px;
  height: 44px;
  object-fit: contain;
  background: #ffffff;
  flex: none;
}
.op-mega__brand-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.op-mega__brand strong {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink);
}
.op-mega__brand span {
  font-size: 11.5px;
  color: var(--sapphire-soft);
}
.op-mega__all {
  margin-top: 6px;
  font-family: var(--font-roman);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--sapphire);
}
.op-mega__visual {
  position: relative;
  overflow: hidden;
  aspect-ratio: 16 / 10;
  border: 1px solid var(--line-strong);
}
.op-mega__visual img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s var(--ease);
}
.op-mega__visual:hover img { transform: scale(1.05); }
.op-mega__visual-cap {
  position: absolute;
  inset: auto 0 0 0;
  padding: 16px 18px;
  background: linear-gradient(transparent, rgba(25, 26, 53, 0.88));
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.op-mega__visual-cap span {
  font-family: var(--font-roman);
  font-size: 9.5px;
  letter-spacing: 0.26em;
  color: var(--champagne-soft);
}
.op-mega__visual-cap strong {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 500;
  color: #ffffff;
}

/* Search Bar */
.op-search {
  background: #ffffff;
  border-top: 1px solid var(--sand);
  border-bottom: 1px solid var(--line-strong);
  padding-block: 18px;
  box-shadow: var(--shadow);
}
.op-search__form {
  display: flex;
  align-items: center;
  gap: 14px;
}
.op-search__input {
  flex: 1;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--line-strong);
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 19px;
  padding: 10px 4px;
  outline: none;
}
.op-search__input:focus { border-bottom-color: var(--sapphire); }
.op-search__input::placeholder { color: var(--ink-faint); }
.op-search__close {
  background: transparent;
  border: 0;
  color: var(--ink-muted);
  font-size: 18px;
  padding: 6px 10px;
}

/* Mobile Menu */
.op-mobile {
  background: #ffffff;
  border-top: 1px solid var(--sand);
  border-bottom: 1px solid var(--line-strong);
  padding-block: 24px 32px;
  max-height: calc(100vh - var(--header-h));
  overflow-y: auto;
  box-shadow: var(--shadow-lg);
}
.op-mobile__links {
  display: flex;
  flex-direction: column;
}
.op-mobile__links a {
  padding: 12px 0;
  border-bottom: 1px solid var(--sand);
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 17px;
  letter-spacing: 0.08em;
}
.op-mobile__group-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--sand);
  padding: 12px 0;
  color: var(--ink);
  font-family: var(--font-display);
  font-size: 17px;
  letter-spacing: 0.08em;
  text-align: left;
  cursor: pointer;
}
.op-mobile__group-btn svg {
  transition: transform 0.2s ease;
  color: var(--sapphire);
}
.op-mobile__group-btn svg.is-open {
  transform: rotate(180deg);
}
.op-mobile__links a.op-mobile__sub {
  padding-left: 14px;
  font-family: var(--font-sans);
  font-size: 13.5px;
  color: var(--ink-soft);
  letter-spacing: 0.03em;
}
.op-mobile__links a.op-mobile__sub--deep {
  padding-left: 30px;
  font-size: 12.5px;
  color: var(--ink-muted);
}
.pt-12 { padding-top: 12px; }

.fade-drop-enter-active, .fade-drop-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}
.fade-drop-enter-from, .fade-drop-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 1280px) {
  .op-hdr__row {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    gap: 12px;
  }
  .op-hdr__nav { display: none; }
  .op-hdr__menu-trigger { display: inline-flex; }
}

@media (max-width: 980px) {
  .hide-xs { display: none !important; }
}

@media (max-width: 640px) {
  .op-hdr__menu-label { display: none; }
  .op-hdr__menu-icon { width: 20px; }
  .op-hdr__icon { width: 34px; height: 38px; }
}
</style>
