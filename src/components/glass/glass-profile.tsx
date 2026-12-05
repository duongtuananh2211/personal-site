import Image from "next/image";
import type { CSSProperties } from "react";
import { MailIcon, PinIcon, SocialIcon } from "@/components/social-icon";
import { profile, type ThumbKind } from "@/content/profile";
import { CopyEmail } from "./copy-email";
import { Floaters } from "./floaters";
import { GlassRuntime } from "./glass-runtime";
import { ProjectArt } from "./project-art";
import { tone } from "./tone";

// Màu nhấn của thẻ dự án trên giao diện kính mờ.
const ACCENT: Record<ThumbKind, string> = {
  cashback: "peach",
  workflow: "mint",
  storefront: "lav",
  lms: "pink",
};

/**
 * Tạm ẩn mọi phần bên dưới màn chào (giới thiệu, kỹ năng, dự án, hành trình, liên hệ).
 * Đổi thành true để hiện lại; khi đó các bước dựng của agent ở trang chủ cũng cần thêm lại
 * (xem FINAL_STAGE trong src/components/studio/bridge.ts và kịch bản trong script.ts).
 */
const SHOW_SECTIONS = false;

/** Thứ tự hiện dần của phần tử trong cùng một hàng. */
const n = (i: number) => ({ "--n": i }) as CSSProperties;

function Chips({ items }: { items: string[] }) {
  // Nhân đôi nhóm để vòng chạy nối liền mạch.
  const chips = [...items, ...items];
  return (
    <>
      <div className="mgrp">
        {chips.map((s, i) => (
          <span className="chip" key={i}>
            {s}
          </span>
        ))}
      </div>
      <div className="mgrp" aria-hidden="true">
        {chips.map((s, i) => (
          <span className="chip" key={i}>
            {s}
          </span>
        ))}
      </div>
    </>
  );
}

/**
 * Trang hồ sơ kính mờ.
 */
export function GlassProfile() {
  const words = profile.statement.trim().split(/\s+/);

  return (
    <>
      <GlassRuntime />
      {SHOW_SECTIONS && <div className="progress" id="progress" aria-hidden="true" />}

      <header className="hero" id="top">
        <div className="grid-dots" aria-hidden="true" />
        <div className="spot" aria-hidden="true" />

        <div className="hero-in" id="heroIn">
          <div className="stage">
            <figure className="portrait rise" style={n(0)}>
              <div className="portrait-clip">
                <Image
                  src="/avatar-sticker.png"
                  width={841}
                  height={1099}
                  sizes="(max-width: 600px) 56vw, 400px"
                  alt={`Chân dung ${profile.name}`}
                  priority
                />
              </div>
            </figure>
            <Floaters />
          </div>
        </div>
        {SHOW_SECTIONS && (
          <a className="cue" href="#ve-minh">
            <span className="mouse" aria-hidden="true">
              <i />
            </span>
            Cuộn xuống
          </a>
        )}
      </header>

      {SHOW_SECTIONS && (
        <div className="sheet">
          <main>
            <section className="wrap block" id="ve-minh">
              <p className="tag">Giới thiệu</p>
              <div className="about">
                <p className="statement" id="statement">
                  {words.map((w, i) => (
                    <span key={i}>
                      <span className="w">{w}</span>{" "}
                    </span>
                  ))}
                </p>
                <dl className="stats">
                  {profile.stats.map((s, i) => (
                    <div className="stat reveal" style={n(i)} key={s.label}>
                      <dd data-to={s.value}>
                        {s.value}
                        {s.suffix}
                      </dd>
                      <dt>
                        <b>{s.label}</b>
                        {s.note}
                      </dt>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            <div className="marquee" aria-label="Kỹ năng và công cụ">
              <div className="mrow">
                <Chips items={profile.skills.solid} />
              </div>
              <div className="mrow rev">
                <Chips items={profile.skills.outline} />
              </div>
            </div>

            <section className="wrap block" id="du-an">
              <div className="head reveal">
                <p className="tag">Dự án nổi bật</p>
                <h2>Những thứ mình đã dựng</h2>
              </div>
              <ol className="works">
                {profile.projects.map((p, i) => (
                  <li className="reveal" style={n(i % 2)} key={p.id}>
                    <article className="work" data-accent={ACCENT[p.thumb]}>
                      <div className="thumb">
                        <ProjectArt kind={p.thumb} />
                        <time className="period">{p.period}</time>
                      </div>
                      <div className="w-main">
                        <h3>{p.title}</h3>
                        <p className="role">
                          {p.company} · {p.role}
                        </p>
                        <p className="desc">{p.description}</p>
                        <ul className="techs">
                          {p.tech.split(" · ").map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                        {p.link && (
                          <a className="btn btn-ghost w-link" href={p.link.href} target="_blank" rel="noopener" data-umami-event="click-external-link">
                            {p.link.label} <span aria-hidden="true">↗</span>
                            <span className="sr"> (mở tab mới)</span>
                          </a>
                        )}
                      </div>
                    </article>
                  </li>
                ))}
              </ol>
            </section>

            <section className="wrap block" id="hanh-trinh">
              <div className="head reveal">
                <p className="tag">Hành trình</p>
                <h2>Đi từ web đến AI</h2>
              </div>
              <ol className="tl">
                {profile.journey.map((j) => (
                  <li className="reveal" key={j.period}>
                    <article className="tl-card">
                      <time>{j.period}</time>
                      <h3>{j.title}</h3>
                      <p className="role">{j.role}</p>
                      <p>{j.description}</p>
                    </article>
                  </li>
                ))}
              </ol>
              <ul className="edu">
                {profile.education.map((e, i) => (
                  <li className="reveal" style={n(i)} key={e.name}>
                    <span className="lk-ic">
                      {i === 0 ? (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="m2 9 10-5 10 5-10 5L2 9Z" />
                          <path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5M22 9v5" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <circle cx="12" cy="9" r="6" />
                          <path d="m8.5 14-1.5 7 5-2.6 5 2.6-1.5-7" />
                        </svg>
                      )}
                    </span>
                    <div>
                      <b>{e.name}</b>
                      <span>{e.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </main>

          <footer className="foot" id="lien-he">
            <div className="wrap">
              <div className="cta-card reveal">
                <p className="tag">Liên hệ</p>
                <h2>
                  Nói chuyện <em>với mình</em>
                </h2>
                <div>
                  <div className="mail">
                    <span className="v" id="contact-email">
                      {profile.contact.email}
                    </span>
                    <CopyEmail value={profile.contact.email} targetId="contact-email" />
                  </div>
                </div>
                <div className="cta-row">
                  <a className="btn btn-primary" href={`mailto:${profile.contact.email}`} target="_top">
                    <MailIcon />
                    Gửi email
                  </a>
                </div>
                <ul className="icons">
                  {profile.socials.map((s) => (
                    <li key={s.url}>
                      <a
                        className={tone(s)}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${s.label} ${s.sub} (mở tab mới)`}
                        data-umami-event="click-external-link"
                      >
                        <SocialIcon kind={s.kind} />
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="where">
                  <PinIcon />
                  {profile.location}
                </p>
              </div>
              <div className="legal">
                <a className="logo" href="#top">
                  {profile.handle}
                </a>
                <span>
                  {profile.name} · {profile.title}
                </span>
              </div>
            </div>
          </footer>
        </div>
      )}
    </>
  );
}
