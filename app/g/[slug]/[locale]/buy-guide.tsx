"use client";

import Image from "next/image";
import { useId, useRef } from "react";

const steps = {
  sk: ["Stiahni si aplikáciu Fitliner", "V aplikácii vyhľadaj", "Pred prvou platbou zavolaj a požiadaj o schválenie členstva.", "Zaplať vstup", "Po zaplatení môžeš okamžite vstúpiť do"],
  en: ["Download the Fitliner app", "In the app, search for", "Before your first payment, call to get your membership approved.", "Pay for your pass", "Once you pay, you can immediately enter"],
  de: ["Lade die Fitliner-App herunter", "Suche in der App nach", "Ruf vor der ersten Zahlung an, um deine Mitgliedschaft freischalten zu lassen.", "Bezahle deinen Eintritt", "Nach der Zahlung hast du sofort Zugang zu"],
  fr: ["Télécharge l’application Fitliner", "Dans l’application, recherche", "Avant ton premier paiement, appelle pour faire valider ton adhésion.", "Paie ton entrée", "Dès le paiement, tu peux entrer chez"],
  es: ["Descarga la app Fitliner", "En la app, busca", "Antes del primer pago, llama para que aprueben tu membresía.", "Paga tu entrada", "Una vez realizado el pago, podrás entrar de inmediato en"],
  "zh-Hans": ["下载 Fitliner 应用", "在应用中搜索", "首次付款前，请致电申请会员资格审核。", "支付入场费", "付款后即可进入"],
};

export default function BuyGuide({ label, close, locale, gym, photo, plan, price, approvalPhone, iphoneHref }: {
  label: string;
  close: string;
  locale: keyof typeof steps;
  gym: string;
  photo: string;
  plan: string;
  price: string;
  approvalPhone?: string;
  iphoneHref?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [download, search, approval, pay, access] = steps[locale];
  return (
    <>
      <button type="button" className="primary buyPass" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        {label} →
      </button>
      <dialog className="buyGuide" ref={dialog} aria-labelledby={heading}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}>
        <div>
          <div className="passCover">
            <Image unoptimized src={photo} alt="" width={960} height={360} />
            <button type="button" aria-label={close} onClick={() => dialog.current?.close()}>×</button>
            <small>{gym}</small>
            <h3 id={heading}>{plan} · {price}</h3>
          </div>
          <ol>
            <li>
              <b>{download}</b>
              <div className="passStores">
                <a href={iphoneHref ?? "https://apps.apple.com/app/id6760855966"} target="_blank" rel="noopener noreferrer">
                  <Image unoptimized src="/badge/appstore.png" width={24} height={26} alt="" />
                  App Store
                </a>
                <a href="https://play.google.com/store/apps/details?id=com.fitliner.app" target="_blank" rel="noopener noreferrer">
                  <Image unoptimized src="/badge/googleplay.png" width={24} height={26} alt="" />
                  Google Play
                </a>
              </div>
            </li>
            <li>
              {search} <b>{gym}</b>
              {approvalPhone && (
                <p>{approval} <a href={"tel:" + approvalPhone.replace(/[^+0-9]/g, "")}>{approvalPhone}</a></p>
              )}
            </li>
            <li><b>{pay}</b></li>
          </ol>
          <div className="passAccess">
            <span aria-hidden="true">✓</span>
            <div>{access} <b>{gym}</b>{locale === "zh-Hans" ? "。" : "."}</div>
          </div>
        </div>
      </dialog>
    </>
  );
}
