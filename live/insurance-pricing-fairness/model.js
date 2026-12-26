// Runs web/model.json in the browser. No libraries, no network, nothing that is typed is sent anywhere.
// NOT INSURANCE ADVICE, NOT FINANCIAL ADVICE and not an offer. Show that sentence next to every price.
//
// price(model.france, x) or price(model.belgium, x) returns, as src/fair_pricing/webmodel.py does,
//   glm, boosting: expected claims in euros a year, each claim up to 100,000 euros
//   factors:       what each column multiplies the GLM's price by, against its first group
//   cheaper_than:  the share of policies whose price is higher
// x holds every name in inputs: a number for those in groups, one of names[...] for the others.

function group(edges, value) {
  const i = edges.filter((e) => e <= value).length;
  return i ? `from ${edges[i - 1]}` : `under ${edges[0]}`;
}

function glmPart(model, x, what) {
  const part = model.glm[what];
  const out = {};
  let price = part.base;
  for (const c of Object.keys(part.factors)) {
    out[c] = part.factors[c][c in model.groups ? group(model.groups[c], x[c]) : x[c]];
    price *= out[c];
  }
  return [price, out];
}

function walk(nodes, row) {
  let n = nodes[0];
  while (n.length > 1) {
    const v = row[n[0]];
    n = nodes[(Array.isArray(n[1]) ? n[1].includes(v) : v <= n[1]) ? n[2] : n[3]];
  }
  return n[0];
}

export function price(model, x) {
  const [number, byNumber] = glmPart(model, x, "number");
  const [size, bySize] = glmPart(model, x, "size");
  const row = model.inputs.map((c) => (c in model.names ? model.names[c].indexOf(x[c]) : x[c]));
  const total = model.trees.reduce((sum, nodes) => sum + walk(nodes, row), 0);
  const boosting = Math.exp(total) * size * model.factor.boosting;
  return {
    glm: number * size * model.factor.glm,
    boosting,
    factors: Object.fromEntries(Object.keys(byNumber).map((c) => [c, byNumber[c] * bySize[c]])),
    cheaper_than: 1 - model.percent.filter((p) => p <= boosting).length / (model.percent.length + 1),
  };
}

// Names of the inputs that lie outside anything the models have seen.
export function outside(model, x) {
  return Object.keys(model.limits).filter((c) => x[c] < model.limits[c][0] || x[c] > model.limits[c][2]);
}
