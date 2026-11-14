/**
 * prompt-renderer.js — Prompt 渲染引擎
 * 移植自 ai_engine.py 的 _render_prompt()
 * 整合：知识库注入 + 话术库注入 + 变量替换
 */

/**
 * 渲染完整的 System Prompt 和 User Prompt
 *
 * @param {object} promptTemplate - { system_prompt, user_prompt_template }
 * @param {object} context - 渲染变量（note_title, comment_content, 等）
 * @param {string} kbContext - 知识库注入文本（来自 knowledge-search.js）
 * @returns {{ systemPrompt: string, userPrompt: string }}
 */
function renderPrompt(promptTemplate, context, kbContext) {
  if (!promptTemplate) {
    throw new Error('未找到提示词模板');
  }

  let system = promptTemplate.system_prompt || '';
  let user = promptTemplate.user_prompt_template || '';

  // 1. 知识库注入（前置到 System Prompt 头部）
  //    知识库只负责「真材料」：数据、结论、操作要点；不负责教用户去哪个平台点哪里
  if (kbContext && kbContext.trim()) {
    system = kbContext +
      '\n\n【知识库使用规则——最高优先级】' +
      '你的回复必须直接引用知识库中的具体数据、结论或操作要点。' +
      '禁止泛泛而谈！禁止只说笼统的话！' +
      '如果知识库有产品操作指引，只在对方问到具体怎么操作时才给；' +
      '否则只引用知识库里的数据与口碑细节，不主动教产品操作路径、不引导去任何平台。\n\n' +
      system;
  }

  // 2. 替换变量占位符（{key} → context[key]）
  const allVars = { ...context };

  // 同时替换 system 和 user 中的占位符
  system = replacePlaceholders(system, allVars);
  user = replacePlaceholders(user, allVars);

  return { systemPrompt: system, userPrompt: user };
}

/**
 * 替换模板中的 {key} 占位符
 */
function replacePlaceholders(template, vars) {
  if (!template) return '';
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    return Object.prototype.hasOwnProperty.call(vars, key)
      ? String(vars[key] ?? '')
      : match;
  });
}

const PromptRenderer = { renderPrompt, replacePlaceholders };

if (typeof module !== 'undefined') {
  module.exports = PromptRenderer;
}
