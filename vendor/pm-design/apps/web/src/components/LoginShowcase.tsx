import { useEffect, useState } from "react";

export type LoginShowcaseSlide = {
  id: string;
  title: string;
  desc: string;
};

export const LOGIN_SHOWCASE_SLIDES: LoginShowcaseSlide[] = [
  {
    id: "chat",
    title: "输入需求",
    desc: "结构化产品经理的工作模式，选择后根据自定义 skill 生成需求分析、prd、原型。",
  },
  {
    id: "output",
    title: "微调需求",
    desc: "左侧看可交互原型，右侧对照 PRD，边预览边改，提供更好的交互体验。",
  },
  {
    id: "share",
    title: "发布需求",
    desc: "一键分享团队成员，无需单独部署，交付更快。",
  },
  {
    id: "library",
    title: "需求复利",
    desc: "沉淀团队知识与可复用原型，下次交付更准更快。",
  },
];

type Props = {
  active: number;
  onSelect: (index: number) => void;
};

/** 左侧流程介绍：聊需求 → 原型/PRD → 分享 → 知识库/原型库 */
export function LoginShowcase({ active, onSelect }: Props) {
  const slide = LOGIN_SHOWCASE_SLIDES[active] ?? LOGIN_SHOWCASE_SLIDES[0];

  return (
    <section className="login-showcase" aria-label="产品流程介绍">
      <header className="login-guide-top">
        <span className="login-guide-brand">
          <span className="login-guide-pm">PM</span>
          <span className="login-guide-design">design</span>
        </span>
      </header>

      <div className="login-showcase-stage" data-slide={slide.id}>
        <div
          key={slide.id}
          className={`login-scene login-scene--${slide.id}`}
          aria-hidden
        >
          {slide.id === "chat" ? <SceneChat /> : null}
          {slide.id === "output" ? <SceneOutput /> : null}
          {slide.id === "share" ? <SceneShare /> : null}
          {slide.id === "library" ? <SceneLibrary /> : null}
        </div>

        <div className="login-showcase-copy">
          <h2>{slide.title}</h2>
          <p>{slide.desc}</p>
        </div>
      </div>

      <div className="login-showcase-dots" role="tablist" aria-label="流程步骤">
        {LOGIN_SHOWCASE_SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-label={s.title}
            className={
              i === active
                ? "login-showcase-dot is-active"
                : "login-showcase-dot"
            }
            onClick={() => onSelect(i)}
          />
        ))}
      </div>
    </section>
  );
}

/** 登录页对话结构示意（对齐产品内 Cursor 对话卡片） */
function SceneChat() {
  return (
    <div className="login-mock login-mock-chat login-mock-dialogue">
      <div className="login-mock-chrome">
        <span />
        <span />
        <span />
      </div>
      <div className="login-dialogue">
        <div className="login-dlg-block login-anim-a">
          <div className="login-dlg-card">
            <div className="login-dlg-card-title">快速确认</div>
            <p className="login-dlg-card-desc">先选择生成模式，然后点继续。</p>
            <div className="login-dlg-field-label">生成模式</div>
            <ul className="login-dlg-radios">
              <li className="is-on">
                <i />
                需求分析 -&gt; PRD -&gt; 原型
              </li>
              <li>
                <i />
                只要需求分析
              </li>
              <li>
                <i />
                需求分析 → PRD（不生成原型）
              </li>
              <li>
                <i />
                只需画原型
              </li>
            </ul>
            <button type="button" className="login-dlg-btn" tabIndex={-1}>
              继续
            </button>
          </div>
        </div>

        <div className="login-dlg-user login-anim-b">
          <strong>已确认生成模式</strong>
          <span>生成模式：需求分析 -&gt; PRD -&gt; 原型</span>
        </div>

        <div className="login-dlg-block login-anim-c">
          <p className="login-dlg-ok">好的。</p>
          <div className="login-dlg-result">
            <div className="login-dlg-result-title">需求分析 已生成</div>
            <p>在右侧预览与修改，这里只做下一步</p>
            <button type="button" className="login-dlg-row" tabIndex={-1}>
              在右侧打开 <span>›</span>
            </button>
            <button type="button" className="login-dlg-row" tabIndex={-1}>
              根据需求分析生成 PRD <span>›</span>
            </button>
          </div>
        </div>

        <div className="login-dlg-action login-anim-d">
          <i aria-hidden>↳</i>
          <div>
            <strong>生成 PRD</strong>
            <span>根据当前需求分析生成文档</span>
          </div>
        </div>

        <div className="login-dlg-block login-anim-e">
          <p className="login-dlg-ok">好的。</p>
          <div className="login-dlg-result">
            <div className="login-dlg-result-title">PRD 已生成</div>
            <p>在右侧预览与修改，这里只做下一步</p>
            <button type="button" className="login-dlg-row" tabIndex={-1}>
              在右侧打开 <span>›</span>
            </button>
            <button type="button" className="login-dlg-row" tabIndex={-1}>
              根据当前 PRD 生成原型 <span>›</span>
            </button>
          </div>
        </div>

        <div className="login-dlg-action login-anim-f">
          <i aria-hidden>↳</i>
          <div>
            <strong>生成原型</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 影响范围 | 原型 | PRD（对齐工作室工作台） */
function SceneOutput() {
  return (
    <div className="login-mock login-mock-studio">
      <div className="login-studio-bar login-anim-a">
        <strong className="login-studio-req-name">需求名称</strong>
        <em>分享</em>
      </div>
      <div className="login-studio-body">
        <section className="login-studio-scope login-anim-a" aria-hidden>
          <div className="login-studio-scope-head">
            <strong>影响范围</strong>
          </div>
          <ul className="login-studio-scope-list">
            <li className="is-hi">
              <i />
              <span />
            </li>
            <li>
              <i />
              <span />
            </li>
            <li>
              <i />
              <span />
            </li>
            <li>
              <i />
              <span />
            </li>
            <li>
              <i />
              <span />
            </li>
          </ul>
        </section>

        <aside className="login-studio-proto login-anim-b" aria-hidden>
          <div className="login-studio-proto-head">
            <strong>原型</strong>
          </div>
          <div className="login-studio-screen">
            <div className="login-studio-screen-nav">
              <b />
              <i />
              <i />
            </div>
            <div className="login-studio-screen-toolbar">
              <span className="is-primary" />
              <span />
              <span />
            </div>
            <div className="login-studio-screen-table">
              <div className="login-studio-tr is-head">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="login-studio-tr">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="login-studio-tr is-hi">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="login-studio-tr">
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
            <div className="login-studio-screen-pager">
              <span />
              <span className="is-on" />
              <span />
            </div>
          </div>
        </aside>

        <section className="login-studio-prd login-anim-c" aria-hidden>
          <div className="login-studio-prd-head">
            <strong>PRD</strong>
          </div>
          <div className="login-studio-prd-skel">
            <i className="login-prd-line is-title" />
            <i className="login-prd-line is-wide" />
            <i className="login-prd-line is-mid" />
            <i className="login-prd-line is-sub" />
            <i className="login-prd-line is-wide" />
            <i className="login-prd-line is-short" />
            <div className="login-prd-table">
              <div className="login-prd-tr is-head">
                <i />
                <i />
              </div>
              <div className="login-prd-tr">
                <i />
                <i />
              </div>
              <div className="login-prd-tr">
                <i />
                <i />
              </div>
              <div className="login-prd-tr">
                <i />
                <i />
              </div>
            </div>
            <i className="login-prd-line is-sub" />
            <i className="login-prd-line is-mid" />
            <i className="login-prd-line is-short" />
          </div>
        </section>
      </div>
    </div>
  );
}

function SceneShare() {
  return (
    <div className="login-mock login-mock-share">
      <div className="login-share-card login-anim-a">
        <div className="login-share-title">分享给团队</div>
        <div className="login-share-link">
          <span>https://share…/p/8f3a</span>
          <em className="login-share-copy">复制</em>
        </div>
        <div className="login-share-meta">只读预览 · 无需部署</div>
        <div className="login-share-pointer" aria-hidden>
          <svg className="login-share-cursor" viewBox="0 0 32 32">
            <path
              fill="currentColor"
              d="M8 3v22l5.2-5.1 3.4 8.1 3.2-1.4-3.4-8.1H24L8 3z"
            />
            <path
              fill="#fff"
              d="M10 7.2 20.2 16h-5.3l3.5 8.2-1.5.6-3.5-8.2L10 20.8V7.2z"
            />
          </svg>
          <span className="login-share-ripple" />
        </div>
        <div className="login-share-copied" aria-hidden>
          已复制
        </div>
      </div>
    </div>
  );
}

function SceneLibrary() {
  return (
    <div className="login-mock login-mock-library">
      <div className="login-lib-col login-anim-a">
        <div className="login-lib-head">知识库</div>
        <div className="login-lib-item" />
        <div className="login-lib-item" />
        <div className="login-lib-item is-hi" />
      </div>
      <div className="login-lib-col login-anim-b">
        <div className="login-lib-head">原型库</div>
        <div className="login-lib-thumbs">
          <span className="login-anim-c" />
          <span className="login-anim-d" />
          <span className="login-anim-e" />
          <span />
        </div>
      </div>
    </div>
  );
}

/** 自动轮播 hook */
export function useLoginShowcase(intervalMs = 6200) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % LOGIN_SHOWCASE_SLIDES.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [paused, intervalMs]);

  return {
    active,
    setActive,
    pause: () => setPaused(true),
    resume: () => setPaused(false),
  };
}
