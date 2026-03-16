(function () {
  const STAT_DEFS = {
    attack: { label: "攻击力", keywords: ["攻击力"], aliases: ["攻击力"] },
    defense: { label: "防御力", keywords: ["防御力"], aliases: ["防御力"] },
    hp: { label: "生命值", keywords: ["生命值", "生命"], aliases: ["生命值", "生命"] },
    resist: { label: "法术抗性", keywords: ["法术抗性"], aliases: ["法术抗性"] },
  };

  const ENEMY_STAT_DEFS = {
    attack: { label: "敌方攻击力", aliases: ["攻击力"] },
    defense: { label: "敌方防御力", aliases: ["防御力"] },
    hp: { label: "敌方生命值", aliases: ["生命值", "生命"] },
  };

  const DAMAGE_TAKEN_DEFS = {
    physical: { label: "物理易伤", aliases: ["受到的物理伤害"] },
    magic: { label: "法术易伤", aliases: ["受到的法术伤害"] },
    pure: { label: "真实易伤", aliases: ["受到的真实伤害"] },
    extra: { label: "额外易伤", aliases: ["受到的伤害提升", "受到的伤害增加"] },
  };

  const TARGET_LABELS = {
    all: "通用",
    melee: "近战",
    ranged: "远程",
    vanguard: "先锋",
    guard: "近卫",
    defender: "重装",
    sniper: "狙击",
    caster: "术师",
    medic: "医疗",
    supporter: "辅助",
    specialist: "特种",
    summon: "召唤物",
    candleholder: "伺烛客",
  };

  const TARGET_RELATIONS = {
    melee: ["vanguard", "guard", "defender", "specialist"],
    ranged: ["sniper", "caster", "medic", "supporter"],
  };

  const TARGET_PATTERNS = [
    { tag: "all", patterns: ["所有我方单位", "所有干员", "我方干员", "全场干员", "所有我方干员"] },
    { tag: "melee", patterns: ["所有我方近战单位", "所有【近战】干员", "近战干员", "地面干员"] },
    { tag: "ranged", patterns: ["所有我方远程单位", "所有【远程】干员", "远程干员"] },
    { tag: "vanguard", patterns: ["【先锋】"] },
    { tag: "guard", patterns: ["【近卫】"] },
    { tag: "defender", patterns: ["【重装】"] },
    { tag: "sniper", patterns: ["【狙击】"] },
    { tag: "caster", patterns: ["【术师】"] },
    { tag: "medic", patterns: ["【医疗】"] },
    { tag: "supporter", patterns: ["【辅助】"] },
    { tag: "specialist", patterns: ["【特种】", "【伏击客】", "【行商】", "【怪杰】"] },
    { tag: "summon", patterns: ["【召唤物】", "召唤物"] },
    { tag: "candleholder", patterns: ["【伺烛客】", "伺烛客"] },
  ];

  const CALC_MODE_MAP = {
    "藏品RUNE（加算）": { family: "relicRune", bucket: "directAdd", label: "藏品Rune 直接加算" },
    "藏品RUNE（乘算）": { family: "relicRune", bucket: "directMul", label: "藏品Rune 直接乘算" },
    "全局BUFF（属性直接加算）": { family: "globalBuff", bucket: "directAdd", label: "全场Buff 直接加算" },
    "全局BUFF（属性直接乘算）": { family: "globalBuff", bucket: "directMul", label: "全场Buff 直接乘算" },
    "全局BUFF（属性最终加算）": { family: "globalBuff", bucket: "finalAdd", label: "全场Buff 最终加算" },
    "全局BUFF（属性最终乘算）": { family: "globalBuff", bucket: "finalMul", label: "全场Buff 最终乘算" },
  };

  const CALC_MODE_OVERRIDES = {
    "黑色郁金香": "全局BUFF（属性直接乘算）",
    "绿叶菜罐头": "全局BUFF（属性直接乘算）",
    "叙拉古人的愤怒": "全局BUFF（属性直接乘算）",
    "《归来》": "全局BUFF（属性直接乘算）",
    "荣耀绶带": "全局BUFF（属性直接乘算）",
    "古乔治营养原浆": "全局BUFF（属性直接乘算）",
    "折戟-裂岩": "全局BUFF（属性直接乘算）",
    "久居之手": "全局BUFF（属性直接乘算）",
    "掠食之手": "全局BUFF（属性直接乘算）",
    "湖中神盾": "全局BUFF（属性直接乘算）",
    "未知仪器": "藏品RUNE（乘算）",
    "魔王的床榻": "全局BUFF（属性直接乘算）",
    "城墙之子": "全局BUFF（属性直接乘算）",
    "支柱-援护": "全局BUFF（属性直接乘算）",
  };

  const state = {
    relics: [],
    filteredRelics: [],
    selected: new Map(),
  };

  const elements = {
    baseAttack: document.getElementById("baseAttack"),
    baseDefense: document.getElementById("baseDefense"),
    baseHp: document.getElementById("baseHp"),
    baseResist: document.getElementById("baseResist"),
    enemyBaseAttack: document.getElementById("enemyBaseAttack"),
    enemyBaseDefense: document.getElementById("enemyBaseDefense"),
    enemyBaseHp: document.getElementById("enemyBaseHp"),
    targetType: document.getElementById("targetType"),
    searchInput: document.getElementById("searchInput"),
    quickFilter: document.getElementById("quickFilter"),
    scopeFilter: document.getElementById("scopeFilter"),
    categoryFilter: document.getElementById("categoryFilter"),
    attackOutside: document.getElementById("attackOutside"),
    attackInside: document.getElementById("attackInside"),
    finalAttack: document.getElementById("finalAttack"),
    defenseOutside: document.getElementById("defenseOutside"),
    defenseInside: document.getElementById("defenseInside"),
    finalDefense: document.getElementById("finalDefense"),
    hpOutside: document.getElementById("hpOutside"),
    hpInside: document.getElementById("hpInside"),
    finalHp: document.getElementById("finalHp"),
    resistOutside: document.getElementById("resistOutside"),
    resistInside: document.getElementById("resistInside"),
    finalResist: document.getElementById("finalResist"),
    enemyAttackModifier: document.getElementById("enemyAttackModifier"),
    enemyFinalAttack: document.getElementById("enemyFinalAttack"),
    enemyDefenseModifier: document.getElementById("enemyDefenseModifier"),
    enemyFinalDefense: document.getElementById("enemyFinalDefense"),
    enemyHpModifier: document.getElementById("enemyHpModifier"),
    enemyFinalHp: document.getElementById("enemyFinalHp"),
    enemyPhysicalTaken: document.getElementById("enemyPhysicalTaken"),
    enemyMagicTaken: document.getElementById("enemyMagicTaken"),
    enemyPureTaken: document.getElementById("enemyPureTaken"),
    enemyExtraTaken: document.getElementById("enemyExtraTaken"),
    summaryText: document.getElementById("summaryText"),
    loadStatus: document.getElementById("loadStatus"),
    relicList: document.getElementById("relicList"),
    recalcBtn: document.getElementById("recalcBtn"),
    clearBtn: document.getElementById("clearBtn"),
  };

  function normalizeText(text) {
    return String(text || "")
      .replace(/\s+/g, "")
      .replace(/％/g, "%");
  }

  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function targetMatches(relicTargets, target) {
    if (!relicTargets.length || relicTargets.includes("all") || target === "all") {
      return true;
    }

    if (relicTargets.includes(target)) {
      return true;
    }

    const expandedTarget = new Set([target, ...(TARGET_RELATIONS[target] || [])]);
    for (const [group, members] of Object.entries(TARGET_RELATIONS)) {
      if (members.includes(target)) {
        expandedTarget.add(group);
      }
    }

    return relicTargets.some((relicTarget) => expandedTarget.has(relicTarget));
  }

  function detectTargets(effectText) {
    const tags = new Set();
    for (const entry of TARGET_PATTERNS) {
      if (entry.patterns.some((pattern) => effectText.includes(pattern))) {
        tags.add(entry.tag);
      }
    }

    if (!tags.size) {
      tags.add("all");
    }

    return [...tags];
  }

  function resolveTargetsFromPrefix(prefix, fallbackText) {
    let lastIndex = -1;
    let matchedTags = [];

    for (const entry of TARGET_PATTERNS) {
      for (const pattern of entry.patterns) {
        const index = prefix.lastIndexOf(pattern);
        if (index > lastIndex) {
          lastIndex = index;
          matchedTags = [entry.tag];
        } else if (index !== -1 && index === lastIndex && !matchedTags.includes(entry.tag)) {
          matchedTags.push(entry.tag);
        }
      }
    }

    if (matchedTags.length) {
      return matchedTags;
    }

    return detectTargets(fallbackText);
  }

  function resolveCalcMode(rawRelic) {
    const modeText = CALC_MODE_OVERRIDES[rawRelic["名称"]] || rawRelic["计算方式"] || "";
    return CALC_MODE_MAP[modeText] || { family: "globalBuff", bucket: "directMul", label: "全场Buff 直接乘算" };
  }

  function parseStatModifiers(effectText) {
    const text = normalizeText(effectText);
    const maxStackMatch = text.match(/最多(?:叠加|提升)(\d+)层|上限(\d+)次|最高叠加(\d+)层|最多\+(\d+)%/);
    const maxStacks = maxStackMatch
      ? Number(maxStackMatch.slice(1).find(Boolean))
      : 1;

    const stats = {};
    const modifiers = [];
    let recognized = false;
    let hasAnyKeyword = false;

    const aliasEntries = Object.entries(STAT_DEFS).flatMap(([key, def]) =>
      def.aliases.map((alias) => [alias, key])
    );
    const sortedAliases = aliasEntries
      .map(([alias]) => alias)
      .sort((a, b) => b.length - a.length);
    const aliasPattern = sortedAliases.join("|");
    const statGroupRegex = new RegExp(
      `((?:${aliasPattern})(?:[、，,及和与](?:${aliasPattern}))*)([+-]\\d+(?:\\.\\d+)?)(%)?`,
      "g"
    );
    const inheritedValueRegex = /([+-]\d+(?:\.\d+)?)(%)?/g;
    const segments = text
      .split(/(?:[；;。]|[，,](?=【|所有|我方|全场|近战|远程|干员|场上|目标|部署))/)
      .map((segment) => segment.trim())
      .filter(Boolean);

    for (const [key, def] of Object.entries(STAT_DEFS)) {
      const hasKeyword = def.keywords.some((keyword) => text.includes(keyword));
      hasAnyKeyword = hasAnyKeyword || hasKeyword;

      stats[key] = {
        percentPerStack: 0,
        flatPerStack: 0,
        hasKeyword,
      };
    }

    let consumedText = "";
    let lastExplicitStats = [];

    for (const segment of segments) {
      let segmentMatched = false;

      for (const match of segment.matchAll(statGroupRegex)) {
        const statGroup = match[1];
        const value = Number(match[2]);
        const isPercent = Boolean(match[3]);
        const matchedStats = new Set();
        const targets = resolveTargetsFromPrefix(`${consumedText}${segment.slice(0, match.index)}`, text);

        for (const alias of sortedAliases) {
          if (statGroup.includes(alias)) {
            matchedStats.add(aliasEntries.find(([name]) => name === alias)[1]);
          }
        }

        if (!matchedStats.size) {
          continue;
        }

        segmentMatched = true;
        lastExplicitStats = [...matchedStats];
        recognized = true;

        for (const statKey of matchedStats) {
          if (isPercent) {
            stats[statKey].percentPerStack += value;
          } else {
            stats[statKey].flatPerStack += value;
          }

          modifiers.push({
            statKey,
            value,
            isPercent,
            targets,
          });
        }
      }

      if (!segmentMatched && lastExplicitStats.length) {
        const inheritedMatch = segment.match(inheritedValueRegex);
        if (inheritedMatch && /额外|再|另|追加/.test(segment)) {
          const value = Number(inheritedMatch[0].replace("%", ""));
          const isPercent = inheritedMatch[0].includes("%");
          const targets = resolveTargetsFromPrefix(`${consumedText}${segment}`, text);

          recognized = true;
          for (const statKey of lastExplicitStats) {
            if (isPercent) {
              stats[statKey].percentPerStack += value;
            } else {
              stats[statKey].flatPerStack += value;
            }

            modifiers.push({
              statKey,
              value,
              isPercent,
              targets,
            });
          }
        }
      }

      consumedText += `${segment}；`;
    }

    return {
      stats,
      modifiers,
      maxStacks: Math.max(1, maxStacks || 1),
      recognized,
      hasAnyKeyword,
    };
  }

  function parseEnemyStatModifiers(effectText) {
    const text = normalizeText(effectText);
    const modifiers = [];

    for (const [statKey, def] of Object.entries(ENEMY_STAT_DEFS)) {
      for (const alias of def.aliases) {
        const regex = new RegExp(`所有敌方单位的${alias}([+-]\\d+(?:\\.\\d+)?)%`, "g");
        for (const match of text.matchAll(regex)) {
          modifiers.push({
            statKey,
            value: Number(match[1]),
            isPercent: true,
          });
        }
      }
    }

    return modifiers;
  }

  function parseDamageTakenModifiers(effectText) {
    const text = normalizeText(effectText);
    const modifiers = [];

    for (const [damageType, def] of Object.entries(DAMAGE_TAKEN_DEFS)) {
      for (const alias of def.aliases) {
        const regex =
          damageType === "extra"
            ? new RegExp(`(?:单位)?${alias}([+-]?\\d+(?:\\.\\d+)?)%`, "g")
            : new RegExp(`所有敌(?:方)?(?:单位|人)${alias}([+-]?\\d+(?:\\.\\d+)?)%`, "g");
        for (const match of text.matchAll(regex)) {
          modifiers.push({
            damageType,
            value: Number(match[1]),
          });
        }
      }
    }

    return modifiers;
  }

  function transformRelic(rawRelic) {
    const effect = rawRelic["效果"] || "";
    const modifiers = parseStatModifiers(effect);
    const enemyModifiers = parseEnemyStatModifiers(effect);
    const damageTakenModifiers = parseDamageTakenModifiers(effect);
    const targets = modifiers.modifiers.length
      ? [...new Set(modifiers.modifiers.flatMap((modifier) => modifier.targets))]
      : detectTargets(effect);
    const category = rawRelic["分类"] || "未分类";
    const notes = [];
    const calcMode = resolveCalcMode(rawRelic);

    if (/持续|触发后|开启技能时|部署后|部署在|每次|每当|仅一次|随机|第一名|最左侧|阻挡|化境地块/.test(effect)) {
      notes.push("条件型效果，需要手动判断是否生效");
    }
    if (!modifiers.recognized && modifiers.hasAnyKeyword) {
      notes.push("包含属性相关描述，但当前未能自动量化");
    }

    return {
      id: `relic-${rawRelic["序号"] || slugify(rawRelic["名称"])}`,
      name: rawRelic["名称"] || "未命名藏品",
      category,
      rarity: rawRelic["稀有度"] || "",
      description: rawRelic["描述"] || "",
      effect,
      targets,
      stats: modifiers.stats,
      modifiers: modifiers.modifiers.map((modifier) => ({
        ...modifier,
        family: calcMode.family,
        bucket: calcMode.bucket,
        modeLabel: calcMode.label,
      })),
      calcMode: calcMode.label,
      enemyModifiers,
      damageTakenModifiers,
      maxStacks: modifiers.maxStacks,
      supported: modifiers.recognized || enemyModifiers.length > 0 || damageTakenModifiers.length > 0,
      notes,
      raw: rawRelic,
    };
  }

  async function loadRelics() {
    const response = await fetch("./界园藏品.json");
    if (!response.ok) {
      throw new Error(`读取界园藏品.json 失败：${response.status}`);
    }

    const rawRelics = await response.json();
    return rawRelics.map(transformRelic);
  }

  function renderCategoryOptions() {
    const categories = [...new Set(state.relics.map((relic) => relic.category))].sort(
      (a, b) => a.localeCompare(b, "zh-CN")
    );

    elements.categoryFilter.innerHTML = [
      '<option value="all">全部分类</option>',
      ...categories.map((category) => `<option value="${category}">${category}</option>`),
    ].join("");
  }

  function getSelectedState(id) {
    return state.selected.get(id) || { checked: false, stack: 1 };
  }

  function formatNumber(value) {
    return Number(value).toFixed(2).replace(/\.00$/, "");
  }

  function buildStageAccumulator() {
    return {
      directAddPercent: 0,
      directAddFlat: 0,
      directMulPercentFactors: [],
      directMulFlat: 0,
      finalAddPercent: 0,
      finalAddFlat: 0,
      finalMulPercentFactors: [],
      finalMulFlat: 0,
    };
  }

  function applyStageBuckets(baseValue, stage) {
    let value = baseValue;

    value = value * (1 + stage.directAddPercent / 100) + stage.directAddFlat;

    for (const factor of stage.directMulPercentFactors) {
      value *= 1 + factor / 100;
    }
    value += stage.directMulFlat;

    value = value * (1 + stage.finalAddPercent / 100) + stage.finalAddFlat;

    for (const factor of stage.finalMulPercentFactors) {
      value *= 1 + factor / 100;
    }
    value += stage.finalMulFlat;

    return value;
  }

  function calculate() {
    const baseAttack = Math.max(0, Number(elements.baseAttack.value || 0));
    const baseDefense = Math.max(0, Number(elements.baseDefense.value || 0));
    const baseHp = Math.max(0, Number(elements.baseHp.value || 0));
    const baseResist = Number(elements.baseResist.value || 0);
    const enemyBaseAttack = Math.max(0, Number(elements.enemyBaseAttack.value || 0));
    const enemyBaseDefense = Math.max(0, Number(elements.enemyBaseDefense.value || 0));
    const enemyBaseHp = Math.max(0, Number(elements.enemyBaseHp.value || 0));
    const targetType = elements.targetType.value;
    const stageTotals = {
      relicRune: {
        attack: buildStageAccumulator(),
        defense: buildStageAccumulator(),
        hp: buildStageAccumulator(),
        resist: buildStageAccumulator(),
      },
      globalBuff: {
        attack: buildStageAccumulator(),
        defense: buildStageAccumulator(),
        hp: buildStageAccumulator(),
        resist: buildStageAccumulator(),
      },
    };
    const displayTotals = {
      attack: { percent: 0, flat: 0 },
      defense: { percent: 0, flat: 0 },
      hp: { percent: 0, flat: 0 },
      resist: { percent: 0, flat: 0 },
    };
    const enemyFactors = {
      attack: [],
      defense: [],
      hp: [],
    };
    const damageTakenTotals = {
      physical: 0,
      magic: 0,
      pure: 0,
      extra: 0,
    };
    const selectedNames = [];

    for (const relic of state.relics) {
      const picked = getSelectedState(relic.id);
      if (!picked.checked || !relic.supported) {
        continue;
      }
      if (!targetMatches(relic.targets, targetType)) {
        continue;
      }

      for (const modifier of relic.modifiers) {
        if (!targetMatches(modifier.targets, targetType)) {
          continue;
        }

        const accumulator = stageTotals[modifier.family][modifier.statKey];
        const scaledValue = modifier.value * picked.stack;

        if (modifier.bucket === "directAdd") {
          if (modifier.isPercent) {
            accumulator.directAddPercent += scaledValue;
          } else {
            accumulator.directAddFlat += scaledValue;
          }
        } else if (modifier.bucket === "directMul") {
          if (modifier.isPercent) {
            accumulator.directMulPercentFactors.push(scaledValue);
          } else {
            accumulator.directMulFlat += scaledValue;
          }
        } else if (modifier.bucket === "finalAdd") {
          if (modifier.isPercent) {
            accumulator.finalAddPercent += scaledValue;
          } else {
            accumulator.finalAddFlat += scaledValue;
          }
        } else if (modifier.bucket === "finalMul") {
          if (modifier.isPercent) {
            accumulator.finalMulPercentFactors.push(scaledValue);
          } else {
            accumulator.finalMulFlat += scaledValue;
          }
        }

        if (modifier.isPercent) {
          displayTotals[modifier.statKey].percent += scaledValue;
        } else {
          displayTotals[modifier.statKey].flat += scaledValue;
        }
      }

      for (const enemyModifier of relic.enemyModifiers) {
        if (enemyModifier.isPercent) {
          enemyFactors[enemyModifier.statKey].push(enemyModifier.value * picked.stack);
        }
      }

      for (const damageTakenModifier of relic.damageTakenModifiers) {
        damageTakenTotals[damageTakenModifier.damageType] += damageTakenModifier.value * picked.stack;
      }
      selectedNames.push(relic.name);
    }

    const relicRuneAttack = Math.round(applyStageBuckets(baseAttack, stageTotals.relicRune.attack));
    const relicRuneDefense = Math.round(applyStageBuckets(baseDefense, stageTotals.relicRune.defense));
    const relicRuneHp = Math.round(applyStageBuckets(baseHp, stageTotals.relicRune.hp));
    const relicRuneResist = Math.round(applyStageBuckets(baseResist, stageTotals.relicRune.resist));

    const finalAttack = applyStageBuckets(relicRuneAttack, stageTotals.globalBuff.attack);
    const finalDefense = applyStageBuckets(relicRuneDefense, stageTotals.globalBuff.defense);
    const finalHp = applyStageBuckets(relicRuneHp, stageTotals.globalBuff.hp);
    const finalResist = applyStageBuckets(relicRuneResist, stageTotals.globalBuff.resist);
    const enemyFinalAttack = enemyFactors.attack.reduce((value, factor) => value * (1 + factor / 100), enemyBaseAttack);
    const enemyFinalDefense = enemyFactors.defense.reduce((value, factor) => value * (1 + factor / 100), enemyBaseDefense);
    const enemyFinalHp = enemyFactors.hp.reduce((value, factor) => value * (1 + factor / 100), enemyBaseHp);
    const enemyAttackPercent = enemyFactors.attack.reduce((factor, value) => factor * (1 + value / 100), 1) - 1;
    const enemyDefensePercent = enemyFactors.defense.reduce((factor, value) => factor * (1 + value / 100), 1) - 1;
    const enemyHpPercent = enemyFactors.hp.reduce((factor, value) => factor * (1 + value / 100), 1) - 1;

    elements.attackOutside.textContent = formatNumber(relicRuneAttack - baseAttack);
    elements.attackInside.textContent = formatNumber(finalAttack - relicRuneAttack);
    elements.finalAttack.textContent = formatNumber(finalAttack);
    elements.defenseOutside.textContent = formatNumber(relicRuneDefense - baseDefense);
    elements.defenseInside.textContent = formatNumber(finalDefense - relicRuneDefense);
    elements.finalDefense.textContent = formatNumber(finalDefense);
    elements.hpOutside.textContent = formatNumber(relicRuneHp - baseHp);
    elements.hpInside.textContent = formatNumber(finalHp - relicRuneHp);
    elements.finalHp.textContent = formatNumber(finalHp);
    elements.resistOutside.textContent = formatNumber(relicRuneResist - baseResist);
    elements.resistInside.textContent = formatNumber(finalResist - relicRuneResist);
    elements.finalResist.textContent = formatNumber(finalResist);
    elements.enemyAttackModifier.textContent = `${formatNumber(enemyAttackPercent * 100)}%`;
    elements.enemyFinalAttack.textContent = formatNumber(enemyFinalAttack);
    elements.enemyDefenseModifier.textContent = `${formatNumber(enemyDefensePercent * 100)}%`;
    elements.enemyFinalDefense.textContent = formatNumber(enemyFinalDefense);
    elements.enemyHpModifier.textContent = `${formatNumber(enemyHpPercent * 100)}%`;
    elements.enemyFinalHp.textContent = formatNumber(enemyFinalHp);
    elements.enemyPhysicalTaken.textContent = `${formatNumber(damageTakenTotals.physical)}%`;
    elements.enemyMagicTaken.textContent = `${formatNumber(damageTakenTotals.magic)}%`;
    elements.enemyPureTaken.textContent = `${formatNumber(damageTakenTotals.pure)}%`;
    elements.enemyExtraTaken.textContent = `${formatNumber(damageTakenTotals.extra)}%`;
    elements.summaryText.textContent = `当前按“${TARGET_LABELS[targetType]}”口径计算，共命中 ${selectedNames.length} 件已勾选且可量化的藏品。输出中的“局外加成”对应藏品Rune阶段，“局内加成”对应关卡内生效阶段。敌方生命、攻击、防御按叠乘计算；物理、法术、真实易伤与额外易伤都是全局Buff后的独立乘区，同类相加、不同乘区叠乘。`;
  }

  function filterRelics() {
    const text = normalizeText(`${elements.searchInput.value}${elements.quickFilter.value}`);
    const scope = elements.scopeFilter.value;
    const category = elements.categoryFilter.value;

    state.filteredRelics = state.relics.filter((relic) => {
      if (category !== "all" && relic.category !== category) {
        return false;
      }

      if (scope === "supported" && !relic.supported) {
        return false;
      }
      if (scope === "selected" && !getSelectedState(relic.id).checked) {
        return false;
      }

      if (!text) {
        return true;
      }

      const haystack = normalizeText(`${relic.name}${relic.effect}${relic.description}${relic.category}`);
      return haystack.includes(text);
    });
  }

  function bindRelicEvents() {
    elements.relicList.querySelectorAll("input[type=checkbox][data-id]").forEach((input) => {
      input.addEventListener("change", (event) => {
        const { id } = event.target.dataset;
        const current = getSelectedState(id);
        state.selected.set(id, { ...current, checked: event.target.checked });
        calculate();
        if (elements.scopeFilter.value === "selected") {
          renderRelics();
        }
      });
    });

    elements.relicList.querySelectorAll("input[data-stack]").forEach((input) => {
      input.addEventListener("input", (event) => {
        const { stack: id, max } = event.target.dataset;
        const current = getSelectedState(id);
        const nextStack = Math.max(1, Math.min(Number(max || 1), Number(event.target.value || 1)));
        state.selected.set(id, { ...current, stack: nextStack });
        event.target.value = String(nextStack);
        calculate();
      });
    });
  }

  function renderRelics() {
    filterRelics();

    if (!state.filteredRelics.length) {
      elements.relicList.innerHTML = '<div class="empty">当前筛选条件下没有藏品。</div>';
      return;
    }

    elements.relicList.innerHTML = state.filteredRelics
      .map((relic) => {
        const selected = getSelectedState(relic.id);
        const tags = [
          relic.category,
          relic.rarity ? `稀有度 ${relic.rarity}` : "",
          relic.calcMode,
          ...relic.targets.map((target) => TARGET_LABELS[target]),
        ].filter(Boolean);

        const effectTags = [];
        if (relic.supported) {
          for (const [statKey, statDef] of Object.entries(STAT_DEFS)) {
            const stat = relic.stats[statKey];
            if (stat.percentPerStack) {
              effectTags.push(`${statDef.label} ${stat.percentPerStack > 0 ? "+" : ""}${stat.percentPerStack}% / 层`);
            }
            if (stat.flatPerStack) {
              effectTags.push(`${statDef.label} ${stat.flatPerStack > 0 ? "+" : ""}${stat.flatPerStack} / 层`);
            }
          }
        } else {
          effectTags.push("未识别出可量化属性值");
        }

        return `
          <article class="relic-item ${relic.supported ? "" : "disabled"}">
            <div class="relic-head">
              <div>
                <label class="relic-name">
                  <input type="checkbox" data-id="${relic.id}" ${selected.checked ? "checked" : ""} ${relic.supported ? "" : "disabled"} />
                  <div>
                    <strong>${relic.name}</strong>
                    <div class="meta">
                      ${tags.map((tag) => `<span class="tag mute">${tag}</span>`).join("")}
                      ${effectTags.map((tag) => `<span class="tag">${tag}</span>`).join("")}
                      ${relic.notes.map((note) => `<span class="tag warn">${note}</span>`).join("")}
                    </div>
                  </div>
                </label>
                <div class="relic-desc">${relic.effect || "无效果描述"}</div>
                ${relic.description ? `<div class="relic-desc">${relic.description}</div>` : ""}
              </div>
              <div class="relic-stack">
                <label for="stack-${relic.id}">层数 / 次数</label>
                <input
                  id="stack-${relic.id}"
                  type="number"
                  min="1"
                  max="${relic.maxStacks}"
                  value="${selected.stack}"
                  data-stack="${relic.id}"
                  data-max="${relic.maxStacks}"
                  ${relic.supported ? "" : "disabled"}
                />
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    bindRelicEvents();
  }

  function clearSelection() {
    state.selected.clear();
    renderRelics();
    calculate();
  }

  function updateStatus(message, isError) {
    elements.loadStatus.textContent = message;
    elements.loadStatus.className = isError ? "status error" : "status";
  }

  function bindPageEvents() {
    elements.baseAttack.addEventListener("input", calculate);
    elements.baseDefense.addEventListener("input", calculate);
    elements.baseHp.addEventListener("input", calculate);
    elements.baseResist.addEventListener("input", calculate);
    elements.enemyBaseAttack.addEventListener("input", calculate);
    elements.enemyBaseDefense.addEventListener("input", calculate);
    elements.enemyBaseHp.addEventListener("input", calculate);
    elements.targetType.addEventListener("change", calculate);
    elements.searchInput.addEventListener("input", renderRelics);
    elements.quickFilter.addEventListener("input", renderRelics);
    elements.scopeFilter.addEventListener("change", renderRelics);
    elements.categoryFilter.addEventListener("change", renderRelics);
    elements.recalcBtn.addEventListener("click", calculate);
    elements.clearBtn.addEventListener("click", clearSelection);
  }

  async function init() {
    bindPageEvents();

    try {
      state.relics = await loadRelics();
      renderCategoryOptions();
      renderRelics();
      calculate();

      const supportedCount = state.relics.filter((relic) => relic.supported).length;
      updateStatus(`已载入 ${state.relics.length} 件藏品，其中 ${supportedCount} 件可直接参与攻击、防御、生命、法抗计算。`, false);
    } catch (error) {
      console.error(error);
      updateStatus(error.message || "载入数据失败。", true);
      elements.relicList.innerHTML = '<div class="empty">未能载入藏品数据，请检查 JSON 文件路径。</div>';
    }
  }

  init();
})();
