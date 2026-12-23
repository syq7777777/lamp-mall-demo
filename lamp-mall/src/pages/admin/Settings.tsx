export const AdminSettings = () => {
  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>展示规则</h1>
          <p>这里说明顾客端和商家端当前实际生效的展示规则。</p>
        </div>
      </header>
      <div className="col" style={{ gap: 16 }}>
        <section className="panel">
          <h2 className="panel-title">首页轮播</h2>
          <p className="tiny muted">顾客端和商家端首页会自动展示前 6 个在售商品，按商品列表顺序取数，不再单独配置轮播图。</p>
        </section>
        <section className="panel">
          <h2 className="panel-title">商品价格</h2>
          <p className="tiny muted">顾客端按有效商家报价中的最低价格展示，商品详情、列表和到手价保持一致；不再使用利润率计算展示价。</p>
        </section>
        <section className="panel">
          <h2 className="panel-title">客服微信</h2>
          <p className="tiny muted">商家的客服微信号和客服二维码在新增或编辑报价时填写。顾客在商品详情点击联系客服时，会读取当前所选报价的客服信息；没有填写时使用平台默认客服。</p>
        </section>
      </div>
    </div>
  )
}
