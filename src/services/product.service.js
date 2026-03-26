/**
 * ProductService — with guaranteed mock fallback
 * File: src/services/product.service.js
 *
 * If the API URL is the placeholder "your-store.com", we skip the network call
 * entirely and go straight to mock data. This means Live Server always works.
 */
import ApiClient from '../api/ApiClient.js';
import { ENV }   from '../config/env.js';

export default class ProductService {

    static _mockCache = null;

    /** True when the API is clearly not configured (placeholder URL). */
    static get _apiReady() {
        return !ENV.API_BASE_URL.includes('your-store.com')
            && ENV.WC_CONSUMER_KEY !== 'ck_REPLACE_WITH_YOUR_KEY';
    }

    /** Lazy-load mock product data once per session. */
    static async _getMock() {
        if (this._mockCache) return this._mockCache;
        // Try multiple paths — works regardless of where Live Server is rooted
        const paths = [
            '/assets/mock/products.json',
            '../assets/mock/products.json',
            './assets/mock/products.json',
        ];
        for (const path of paths) {
            try {
                const res = await fetch(path);
                if (!res.ok) continue;
                this._mockCache = await res.json();
                return this._mockCache;
            } catch { /* try next */ }
        }
        console.warn('[ProductService] Mock data unavailable — using built-in fallback.');
        this._mockCache = this._builtinMock();
        return this._mockCache;
    }

    /**
     * Fetch products. Falls back to mock data when API is not configured or fails.
     * @param {Object} params
     * @returns {Promise<Array>}
     */
    static async getProducts(params = {}) {
        if (this._apiReady) {
            try {
                const rawData = await ApiClient.get('/products', params);
                if (Array.isArray(rawData) && rawData.length > 0) {
                    return this._formatProducts(rawData);
                }
            } catch {
                console.warn('[ProductService] API error. Falling back to mock data.');
            }
        }
        const mock = await this._getMock();
        return this._formatProducts(mock).slice(0, params.per_page ?? 20);
    }

    /**
     * Fetch a single product by ID.
     * @param {number|string} id
     * @returns {Promise<Object>}
     */
    static async getProductById(id) {
        if (this._apiReady) {
            try {
                const rawData = await ApiClient.get(`/products/${id}`);
                return this._formatProduct(rawData);
            } catch { /* fall through */ }
        }
        const mock  = await this._getMock();
        // Match by numeric ID or by slug so either kind of URL works
        const found = mock.find(p =>
            String(p.id) === String(id) || p.slug === String(id)
        );
        if (found) return this._formatProduct(found);
        throw new Error(`المنتج "${id}" غير موجود في البيانات (IDs متاحة: ${mock.map(p=>p.id).join(', ')}).`);
    }

    // ── Formatters ──────────────────────────────────────────────────────────

    static _formatProducts(list) {
        if (!Array.isArray(list)) return [];
        return list.map(p => this._formatProduct(p));
    }

    static _formatProduct(p) {
        const _strip = (html) => {
            if (!html) return '';
            try { return new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''; }
            catch { return html.replace(/<[^>]+>/g, ''); }
        };

        const salePrice = p.sale_price ? parseFloat(p.sale_price) : null;
        const regPrice  = parseFloat(p.regular_price || p.price || 0);

        return {
            id:           p.id,
            slug:         p.slug ?? String(p.id),
            name:         p.name ?? '',
            price:        parseFloat(p.price || 0),
            regularPrice: regPrice,
            salePrice:    salePrice,
            onSale:       Boolean(salePrice && salePrice < regPrice),
            description:  _strip(p.description || ''),
            shortDesc:    _strip(p.short_description || ''),
            image:        p.images?.[0]?.src ?? '/assets/images/placeholder.svg',
            images:       p.images ?? [],
            categories:   p.categories ?? [],
            tags:         (p.tags ?? []).map(t => t.name ?? t),
            inStock:      (p.stock_status ?? 'instock') === 'instock',
            attributes:   p.attributes ?? [],
            relatedIds:   p.related_ids ?? [],
        };
    }

    // ── Built-in minimal fallback (no network needed) ────────────────────────
    static _builtinMock() {
        return [
            { id:1,  name:'قميص لينن أبيض كلاسيك',  slug:'white-linen-shirt',        price:'299',  regular_price:'399',  sale_price:'299',  on_sale:true,  stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=600&auto=format&fit=crop'}], categories:[{id:1,name:'قمصان',slug:'shirts'}],    tags:[{name:'كاجوال'},{name:'رجالي'},{name:'صيفي'}],              short_description:'قميص لينن كلاسيك عالي الجودة' },
            { id:2,  name:'بنطلون جينز سليم فيت',    slug:'slim-fit-jeans',           price:'450',  regular_price:'450',  sale_price:'',     on_sale:false, stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&auto=format&fit=crop'}], categories:[{id:2,name:'بناطيل',slug:'pants'}],   tags:[{name:'جينز'},{name:'كلاسيك'},{name:'رجالي'}],            short_description:'بنطلون جينز سليم فيت مريح' },
            { id:3,  name:'فستان سهرة فاخر',          slug:'luxury-evening-dress',     price:'650',  regular_price:'850',  sale_price:'650',  on_sale:true,  stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&auto=format&fit=crop'}], categories:[{id:3,name:'فساتين',slug:'dresses'}],  tags:[{name:'سهرة'},{name:'حريمي'},{name:'فاخر'}],              short_description:'فستان سهرة أنيق فاخر' },
            { id:4,  name:'تيشيرت قطن بيسيك أسود',   slug:'black-basic-tshirt',       price:'180',  regular_price:'180',  sale_price:'',     on_sale:false, stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&auto=format&fit=crop'}], categories:[{id:4,name:'تيشيرتات',slug:'tshirts'}],tags:[{name:'قطن'},{name:'بيسيك'},{name:'يومي'},{name:'رجالي'}],  short_description:'تيشيرت قطن 100% ناعم' },
            { id:5,  name:'جاكيت جلد طبيعي فاخر',    slug:'luxury-leather-jacket',    price:'1200', regular_price:'1500', sale_price:'1200', on_sale:true,  stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=600&auto=format&fit=crop'}], categories:[{id:5,name:'جاكيتات',slug:'jackets'}], tags:[{name:'جلد'},{name:'شتوي'},{name:'فاخر'},{name:'رجالي'}],  short_description:'جاكيت جلد طبيعي فاخر' },
            { id:6,  name:'حذاء رياضي خفيف',          slug:'light-sneakers',           price:'550',  regular_price:'550',  sale_price:'',     on_sale:false, stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop'}], categories:[{id:6,name:'أحذية',slug:'shoes'}],     tags:[{name:'رياضي'},{name:'كاجوال'},{name:'خفيف'},{name:'رجالي'}], short_description:'حذاء رياضي خفيف ومريح' },
            { id:7,  name:'تنورة ميدي زهرية',         slug:'floral-midi-skirt',        price:'320',  regular_price:'420',  sale_price:'320',  on_sale:true,  stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=600&auto=format&fit=crop'}], categories:[{id:7,name:'تنانير',slug:'skirts'}],   tags:[{name:'ربيعي'},{name:'زهري'},{name:'حريمي'}],             short_description:'تنورة ميدي بطبعة زهرية' },
            { id:8,  name:'حقيبة جلد بني فاخرة',      slug:'luxury-brown-leather-bag', price:'800',  regular_price:'800',  sale_price:'',     on_sale:false, stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&auto=format&fit=crop'}], categories:[{id:8,name:'حقائب',slug:'bags'}],      tags:[{name:'جلد'},{name:'كلاسيك'},{name:'فاخر'},{name:'حريمي'}], short_description:'حقيبة جلد طبيعي فاخرة' },
            { id:9,  name:'بلوزة حرير أنيقة',         slug:'elegant-silk-blouse',      price:'380',  regular_price:'480',  sale_price:'380',  on_sale:true,  stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1564257631407-4deb1f99d992?w=600&auto=format&fit=crop'}], categories:[{id:1,name:'قمصان',slug:'shirts'}],    tags:[{name:'حرير'},{name:'أنيق'},{name:'حريمي'}],              short_description:'بلوزة حرير ناعمة بقصة أنيقة' },
            { id:10, name:'بدلة رسمية كحلي',          slug:'navy-formal-suit',         price:'2200', regular_price:'2800', sale_price:'2200', on_sale:true,  stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600&auto=format&fit=crop'}], categories:[{id:9,name:'بدلات',slug:'suits'}],     tags:[{name:'رسمي'},{name:'رجالي'},{name:'فاخر'}],              short_description:'بدلة رسمية كحلي فاخرة' },
            { id:11, name:'فستان كاجوال صيفي',        slug:'summer-casual-dress',      price:'290',  regular_price:'290',  sale_price:'',     on_sale:false, stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&auto=format&fit=crop'}], categories:[{id:3,name:'فساتين',slug:'dresses'}],  tags:[{name:'صيفي'},{name:'كاجوال'},{name:'حريمي'}],            short_description:'فستان كاجوال صيفي خفيف' },
            { id:12, name:'حذاء كعب عالي فاخر',       slug:'luxury-heels',             price:'750',  regular_price:'950',  sale_price:'750',  on_sale:true,  stock_status:'instock', images:[{src:'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&auto=format&fit=crop'}], categories:[{id:6,name:'أحذية',slug:'shoes'}],     tags:[{name:'كعب'},{name:'أنيق'},{name:'حريمي'}],               short_description:'حذاء كعب عالي فاخر' },
        ];
    }
}

