import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Brand } from '../components/CustomerShell'
import { demoAccounts } from '../api'
import { errorMessage, useApp } from '../state/AppContext'

export type LoginMode = 'customer' | 'merchant' | 'admin'

const copy: Record<
  LoginMode,
  { title: string; tag: string; h1: string; sub: string; hint: string; button: string }
> = {
  customer: {
    title: '顾客登录',
    tag: '顾客端',
    h1: '光，是家\n最后一件家具',
    sub: '按空间、参数或一张图片找灯，比较各家商家报价，在线支付并跟踪履约。',
    hint: '',
    button: '以顾客身份登录',
  },
  merchant: {
    title: '商家登录',
    tag: '商家工作台',
    h1: '把灯\n卖到需要它的人手上',
    sub: '资质入驻、商品与 SKU、报价与库存、订单确认与发货，一个工作台处理完。',
    hint: '',
    button: '以商家身份登录',
  },
  admin: {
    title: '平台登录',
    tag: '平台管理端',
    h1: '守住平台\n商品与交易秩序',
    sub: '审核商家资质、商品与报价，处理异常订单，管理账号权限并留存审计记录。',
    hint: '仅平台管理员可进入；所有审核与关键操作都会写入审计日志。',
    button: '以平台管理员身份登录',
  },
}

export const Login = ({ mode }: { mode: LoginMode }) => {
  const { user, login, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const isCustomer = mode === 'customer'
  const text = copy[mode]
  const accounts = demoAccounts().filter((a) => a.role === mode)

  if (user) {
    return <Navigate to={isCustomer ? (params.get('next') ?? '/') : '/'} replace />
  }

  const doLogin = async (p: string, pwd: string) => {
    setBusy(true)
    setError(null)
    try {
      const account = await login(p, pwd)
      toast(`欢迎回来，${account.name}`, 'success')
      navigate(isCustomer ? (params.get('next') ?? '/') : '/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void doLogin(phone, password)
  }

  const quick = async (account: { phone: string; password: string }) => {
    setPhone(account.phone)
    setPassword(account.password)
    await doLogin(account.phone, account.password)
  }

  return (
    <div className="login-stage">
      <div className="login-panel">
        <aside className="login-aside">
          <div className="login-aside-top">
            <Brand light />
            <span className="login-aside-tag">{text.tag}</span>
          </div>
          <div className="login-aside-copy">
            <h1>
              {text.h1.split('\n').map((line, index) => (
                <span key={line}>
                  {line}
                  {index === 0 ? <br /> : null}
                </span>
              ))}
            </h1>
            <p>{text.sub}</p>
          </div>
        </aside>

        <main className="login-main">
          <div className="login-brand">
            <Brand />
          </div>
          <h2>{text.title}</h2>
          {text.hint ? <p className="muted tiny">{text.hint}</p> : null}

          <form className="col" onSubmit={submit}>
            <div className="field">
              <label htmlFor="login-phone">手机号</label>
              <input
                id="login-phone"
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="请输入手机号"
                inputMode="tel"
                autoComplete="username"
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">密码</label>
              <input
                id="login-password"
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="演示密码 123456"
                autoComplete="current-password"
              />
            </div>
            {error ? <div className="field-error">{error}</div> : null}
            <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={busy}>
              {busy ? '登录中…' : text.button}
            </button>
          </form>

          <div className="login-demos">
            <span className="muted tiny">一键体验</span>
            {accounts.map((account) => (
              <button key={account.phone} className="demo-account" onClick={() => void quick(account)}>
                <span className="demo-avatar">
                  <Icon
                    name={account.role === 'customer' ? 'user' : account.role === 'merchant' ? 'box' : 'shield'}
                    size={15}
                  />
                </span>
                <span>
                  <strong>{account.label}</strong>
                  <em className="tiny muted">
                    {account.phone} / {account.password}
                  </em>
                </span>
                <Icon name="arrowRight" size={15} />
              </button>
            ))}
          </div>

          {isCustomer ? (
            <Link className="btn btn-quiet btn-block" to="/">
              先随便逛逛，不登录
            </Link>
          ) : null}
        </main>
      </div>
    </div>
  )
}
