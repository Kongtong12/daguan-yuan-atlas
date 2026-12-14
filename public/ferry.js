// <taixu-ferry href="https://your-garden.example/"></taixu-ferry>
(() => {
  const base = new URL("./", document.currentScript.src);
  if (!customElements.get("taixu-ferry"))
    customElements.define(
      "taixu-ferry",
      class extends HTMLElement {
        static observedAttributes = ["href"];
        constructor() {
          super();
          const shadow = this.attachShadow({ mode: "open" });
          shadow.innerHTML = `<style>
 :host{display:inline-block;vertical-align:middle}
 a{display:grid;place-items:center;width:3.5em;height:10.8em;font:normal 19px/1.4 'STKaiti','KaiTi','Noto Serif CJK SC',serif;color:#f1deb2;text-decoration:none;
 background:linear-gradient(105deg,#525951,#293b39 52%,#384742);box-shadow:0 .3em .6em #201b1550;clip-path:polygon(0 8%,10% 8%,10% 4%,50% 0,90% 4%,90% 8%,100% 8%,100% 100%,0 100%);transition:filter .45s}
 span{padding:.9em .31em .5em;border:1px solid #c9b58982;writing-mode:vertical-rl;letter-spacing:.5em}
 span:after{content:"渡";margin:.4em auto 0;background:#994b36;padding:.1em .2em;color:#ffebc9;letter-spacing:0;font-size:10px;display:inline-block}
 a:hover,a:focus-visible{filter:brightness(1.32);outline:2px solid #ffe4a3;outline-offset:-6px}
 </style><a part="stele" aria-label="太虚津渡，进入大观园"><span>太虚津渡</span></a>`;
        }
        attributeChangedCallback() {
          this.connectedCallback();
        }
        connectedCallback() {
          const url = this.getAttribute("href")
            ? new URL(this.getAttribute("href"), document.baseURI)
            : base;
          if (
            ["http:", "https:"].includes(url.protocol) ||
            (url.protocol === "file:" && location.protocol === "file:")
          )
            this.shadowRoot.querySelector("a").href = url.href;
        }
      },
    );
})();
