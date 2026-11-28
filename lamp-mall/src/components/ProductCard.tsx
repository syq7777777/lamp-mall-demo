import { Link } from 'react-router-dom'
import type { ProductCardView } from '../lib/catalog'
import { money } from '../lib/format'

export const ProductCard = ({ product }: { product: ProductCardView }) => (
  <Link to={`/product/${product.id}`} className="product-card">
    <div className="product-media">
      <img src={product.image} alt={product.title} loading="lazy" />
      {product.merchantCount > 1 ? (
        <span className="product-flag">{product.merchantCount} 家报价</span>
      ) : null}
    </div>
    <div className="product-body">
      <div className="product-meta">
        <span>{product.space}</span>
        <span className="dot" />
        <span>{product.style}</span>
      </div>
      <h3 className="product-title">{product.title}</h3>
      <div className="product-price-row">
        <span className="product-price">
          <span className="price-symbol">¥</span>
          <span className="price">{money(product.minPrice)}</span>
          {product.maxPrice > product.minPrice ? (
            <span className="product-price-range">– {money(product.maxPrice)}</span>
          ) : null}
        </span>
        <span className="product-sku">{product.skuCount} 个规格</span>
      </div>
    </div>
  </Link>
)
