// Categories ke UI helpers: parent chunne ki list (backend ke niyam yahan bhi, taaki galat option dikhe hi nahi).

/** Node ke neeche kitne level (khud = 1) */
const height = (node) => 1 + (node.children.length ? Math.max(...node.children.map(height)) : 0);

const findNode = (nodes, id) => {
  for (const n of nodes) {
    if (n.id === id) return n;
    const inner = findNode(n.children, id);
    if (inner) return inner;
  }
  return null;
};

/**
 * Ped -> select ke options (andar wale aage khiske hue).
 *   targetShopId: nayi/badli category kis shop ki hai (null = global)
 *   selfId:       edit ho rahi category (khud aur apne andar wali parent nahi ban sakti)
 *   maxDepth:     backend ki seema
 * Global category ka parent sirf global; shop category ka parent global ya usi shop ki.
 */
export const parentOptions = (tree, { targetShopId = null, selfId = null, maxDepth = 3 } = {}) => {
  const self = selfId ? findNode(tree, selfId) : null;
  const selfHeight = self ? height(self) : 1;
  const options = [];

  const walk = (nodes, depth) => {
    for (const node of nodes) {
      if (node.id === selfId) continue; // khud aur uske andar ke sab
      const compatible = node.shopId === null || node.shopId === targetShopId;
      if (!compatible) continue;
      options.push({
        value: String(node.id),
        label: `${"   ".repeat(depth - 1)}${depth > 1 ? "› " : ""}${node.name}`,
        disabled: depth + selfHeight > maxDepth,
      });
      walk(node.children, depth + 1);
    }
  };
  walk(tree, 1);
  return options;
};

export const STATUS_TONE = { active: "success", inactive: "neutral" };
