* { box-sizing: border-box; margin: 0; }
body { font-family: 'Avenir Next', 'Segoe UI', sans-serif; color: #172033; background: #fff; }
button, input, textarea { font: inherit; color: inherit; }
button { background: none; border: 0; cursor: pointer; }
.app { display: grid; grid-template-columns: 260px 1fr; height: 100dvh; }
.sidebar { background: #eef1f7; padding: 20px 14px; overflow-y: auto; }
h1 { font-size: 1.3rem; margin-bottom: 20px; }
details { margin-bottom: 14px; }
summary { cursor: pointer; font-weight: 700; padding: 8px 10px; background: var(--accent); color: #fff; border-radius: 8px 8px 0 0; width: 70%; }
ul { list-style: none; padding: 0; border-top: 3px solid var(--accent); background: #fff; }
li { display: flex; }
li button:first-child { flex: 1; text-align: left; padding: 8px 10px; }
li button:last-child { padding: 0 10px; }
li.active { background: #dfe5f5; font-weight: 600; }
.add { padding: 8px 10px; font-size: .9rem; }
.chat, .terminal, .empty { min-height: 0; min-width: 0; }
.chat { display: flex; flex-direction: column; }
header { padding: 16px 24px; border-bottom: 3px solid var(--accent); }
.messages { flex: 1; overflow-y: auto; padding: 24px; display: flex; flex-direction: column; gap: 12px; }
.msg { max-width: min(65ch, 90%); padding: 10px 14px; border-radius: 12px; white-space: pre-wrap; background: #eef1f7; align-self: flex-start; }
.msg.user { align-self: flex-end; background: var(--accent); color: #fff; }
form { display: flex; gap: 8px; padding: 16px 24px; }
input { flex: 1; min-width: 0; padding: 12px; border: 1px solid #aab3c5; border-radius: 8px; }
form button { background: var(--accent); color: #fff; padding: 0 20px; border-radius: 8px; }
.empty { padding: 40px; }
.terminal { background: #15102a; color: #e8e3ff; padding: 20px; overflow-y: auto; font: 14px/1.6 ui-monospace, Consolas, monospace; }
pre { font: inherit; white-space: pre-wrap; margin: 8px 0; }
pre.user { color: #7ee7c7; }
.terminal label { display: flex; gap: 8px; }
textarea { flex: 1; background: transparent; border: 0; resize: none; color: #7ee7c7; }
:focus-visible { outline: 2px solid var(--accent, #2f5bea); outline-offset: 2px; }
@media (max-width: 650px) {
  .app { grid-template-columns: 1fr; grid-template-rows: 38dvh 1fr; }
}
