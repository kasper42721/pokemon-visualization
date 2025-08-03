let currentViz = 1;
let mode = "standard";
let pokemonData = [];

const colours = {
	normal: '#A8A77A',
	fire: '#EE8130',
	water: '#6390F0',
	electric: '#F7D02C',
	grass: '#7AC74C',
	ice: '#96D9D6',
	fighting: '#C22E28',
	poison: '#A33EA1',
	ground: '#E2BF65',
	flying: '#A98FF3',
	psychic: '#F95587',
	bug: '#A6B91A',
	rock: '#B6A136',
	ghost: '#735797',
	dragon: '#6F35FC',
	dark: '#705746',
	steel: '#B7B7CE',
	fairy: '#D685AD',
};

const margin = {top: 60, right: 150, bottom: 60, left: 60};
const width = 800, height = 500;
const innerWidth = width - margin.left - margin.right;
const innerHeight = height - margin.top - margin.bottom;

const tooltip = d3.select("#tooltip");

d3.csv("data/pokemon.csv").then(data => {
  data.forEach(d => {
    d.hp = +d.hp;
    d.attack = +d.attack;
    d.sp_attack = +d.sp_attack;
    d.defense = +d.defense;
    d.sp_defense = +d.sp_defense;
    d.speed = +d.speed;
    d.BST = d.hp + d.attack + d.sp_attack + d.defense + d.sp_defense + d.speed;
    d.is_legendary = +d.is_legendary;
  });
  pokemonData = data;
  renderViz(currentViz);
});

// === Utilities ===
function getTypeAverages(stat, mode) {
  const typeMap = new Map();
  pokemonData.forEach(p => {
    const val = p[stat];
    const t1 = p.type1.toLowerCase();
    const t2 = p.type2 ? p.type2.toLowerCase() : null;

    if (mode === "standard") {
      addToType(t1, val);
      if (t2) addToType(t2, val);
    }
    if (mode === "primary") {
      addToType(t1, val);
    }
    if (mode === "single") {
      if (!t2) addToType(t1, val);
    }
  });

  function addToType(type, value) {
    if (!typeMap.has(type)) typeMap.set(type, []);
    typeMap.get(type).push(value);
  }

  const result = [];
  for (let [type, values] of typeMap) {
    result.push({ type, value: d3.mean(values) });
  }
  return result;
}

function getBSTByTypeAndGen(mode) {
  const map = new Map();

  pokemonData.forEach(p => {
    const gen = +p.generation;
    const val = p.BST;
    const t1 = p.type1.toLowerCase();
    const t2 = p.type2 ? p.type2.toLowerCase() : null;

    function add(gen, type, val) {
      const key = `${gen}-${type}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(val);
    }

    if (mode === "standard") {
      add(gen, t1, val);
      if (t2) add(gen, t2, val);
    }
    if (mode === "primary") {
      add(gen, t1, val);
    }
  });

  const data = [];
  map.forEach((vals, key) => {
    const [gen, type] = key.split("-");
    data.push({
      generation: +gen,
      type: type,
      value: d3.mean(vals)
    });
  });

  return data;
}

function getDeviationData(mode) {
  const globalAvg = d3.mean(pokemonData, d => d.BST);
  const typeMap = new Map();

  pokemonData.forEach(p => {
    const val = p.BST;
    const t1 = p.type1.toLowerCase();
    const t2 = p.type2 ? p.type2.toLowerCase() : null;

    function add(type, val) {
      if (!typeMap.has(type)) typeMap.set(type, { above: 0, below: 0, total: 0 });
      const entry = typeMap.get(type);
      if (val >= globalAvg) entry.above++;
      else entry.below++;
      entry.total++;
    }

    if (mode === "standard") {
      add(t1, val);
      if (t2) add(t2, val);
    }
    if (mode === "primary") {
      add(t1, val);
    }
  });

  const result = [];
  for (let [type, counts] of typeMap) {
    result.push({
      type,
      above: (counts.above / counts.total) * 100,
      below: (counts.below / counts.total) * 100
    });
  }

  return { data: result, globalAvg };
}

function getLegendaryTypeData(mode) {
  const typeCounts = new Map();
  let total = 0;

  pokemonData.forEach(p => {
    if (+p.is_legendary !== 1) return;
    const t1 = p.type1.toLowerCase();
    const t2 = p.type2 ? p.type2.toLowerCase() : null;

    function add(type) {
      if (!typeCounts.has(type)) typeCounts.set(type, 0);
      typeCounts.set(type, typeCounts.get(type) + 1);
      total++;
    }

    if (mode === "standard") {
      add(t1);
      if (t2) add(t2);
    }
    if (mode === "primary") {
      add(t1);
    }
  });

  const result = Array.from(typeCounts, ([type, count]) => ({
    type,
    count,
    percent: (count / total) * 100
  }));
  return result;
}

// === Navigation ===
d3.select("#next-btn").on("click", () => { currentViz = currentViz === 4 ? 1 : currentViz + 1; renderViz(currentViz); });
d3.select("#prev-btn").on("click", () => { currentViz = currentViz === 1 ? 4 : currentViz - 1; renderViz(currentViz); });
d3.selectAll(".mode-btn").on("click", function() { mode = d3.select(this).attr("data-mode"); renderViz(currentViz); });

// === Render functions ===
function renderViz(vizNum) {
  d3.select("#viz-container").html("");
  d3.select("#viz-description").html(""); // Clear previous text

  if (vizNum === 1) {
    renderViz1();
    d3.select("#viz-description").html("Don't believe me, believe the STATS ! Dragon Types dominate - ranking 1st in average BST (Base Stats Total) and top 5 across all individual stats. When we consider only Primary Types, they become even more dominating - ranking top3 for all stats. Still not convinced? Click Next.");
  }
  if (vizNum === 2) {
    renderViz2();
    d3.select("#viz-description").html("This trend of dominating stats is not recent, throughout generations Dragon Types are, if not the top, among the top types for average BST. In fact, in Gen 3 Dragon Types were ~100 points clear of rank 2. Need even more proof? Go next again.");
  }
  if (vizNum === 3) {
    renderViz3();
    d3.select("#viz-description").html("Some would say maybe there are couple of powerful Dragon pokemon skewing the stats? But no, 66% of Dragon Types have above average BST second only to the powerful Steel types with outlier Defence stats. Go next if you're still not convinced.");
  }
  if (vizNum === 4) {
    renderViz4();
    d3.select("#viz-description").html("Not only just in stats, Dragon Types are cool. They are 2nd most common Legendary Type.");
  }
}

// === Viz 1 ===
function renderViz1() {
  const stats = ["BST","hp","attack","defense","sp_attack","sp_defense","speed"];
  let activeStat = "BST";

  const container = d3.select("#viz-container");
  const tabContainer = container.append("div").attr("id", "tabs");

  stats.forEach(stat => {
    tabContainer.append("button")
      .text(stat)
      .on("click", () => { activeStat = stat; drawBar(stat); });
  });

  const svg = container.append("svg")
    .attr("width", width)
    .attr("height", height)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  function drawBar(stat) {
    svg.selectAll("*").remove();
    const avg = getTypeAverages(stat, mode);

    const x = d3.scaleBand()
      .domain(avg.map(d => d.type))
      .range([0, innerWidth])
      .padding(0.2);

    const y = d3.scaleLinear()
      .domain([0, d3.max(avg, d => d.value)]).nice()
      .range([innerHeight, 0]);

    svg.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(x));

    svg.append("g")
      .call(d3.axisLeft(y));

    svg.selectAll(".bar")
      .data(avg)
      .enter()
      .append("rect")
      .attr("class", "bar")
      .attr("x", d => x(d.type))
      .attr("y", d => y(d.value))
      .attr("width", x.bandwidth())
      .attr("height", d => innerHeight - y(d.value))
      .attr("fill", d => colours[d.type.toLowerCase()] || "gray")
      .on("mouseover", function(e, d) {
        d3.select(this).attr("stroke", "#000").attr("stroke-width", 2).attr("opacity", 0.8);
        tooltip.style("opacity", 1).html(`${d.type}: ${d.value.toFixed(1)}`)
          .style("left", (e.pageX + 10) + "px").style("top", (e.pageY - 20) + "px");
      })
      .on("mouseout", function(e, d) {
        d3.select(this).attr("stroke", "none").attr("opacity", 1);
        tooltip.style("opacity", 0);
      });

    // === Dragon annotation ===
    const sorted = [...avg].sort((a, b) => b.value - a.value);
    const dragonIndex = sorted.findIndex(d => d.type.toLowerCase() === "dragon");
    const rank = dragonIndex + 1;
    const dragonAvg = avg.find(d => d.type.toLowerCase() === "dragon");

    const annotationY = innerHeight - 40;
    if (dragonAvg) {
      const annotations = [{
        note: {
          title: "Dragon Type",
          label: `${rank}${rank === 1 ? 'st' : rank === 2 ? 'nd' : rank === 3 ? 'rd' : 'th'} position in ${stat}`,
          wrap: 180
        },
        connector: {
          end: "arrow",
          type: "line",
          lineType: "horizontal"
        },
        x: x(dragonAvg.type) + x.bandwidth()/2,
        y: annotationY,
        dx: 150,
        dy: -20
      }];
      const makeAnn = d3.annotation().annotations(annotations);
      svg.append("g").call(makeAnn);
    }
  }

  drawBar(activeStat);
}

// === Viz 2 ===

function renderViz2() {
  const data = getBSTByTypeAndGen(mode);

  const gens = [...new Set(data.map(d => d.generation))].sort(d3.ascending);
  const types = [...new Set(data.map(d => d.type))];

  const container = d3.select("#viz-container");
  const svg = container.append("svg")
    .attr("width", width)
    .attr("height", height)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const x = d3.scaleLinear()
    .domain(d3.extent(gens))
    .range([0, innerWidth])
    .nice();

  const y = d3.scaleLinear()
    .domain([250, d3.max(data, d => d.value)]).nice()
    .range([innerHeight, 0]);

  svg.append("g")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(d3.axisBottom(x).ticks(gens.length).tickFormat(d3.format("d")));

  svg.append("g").call(d3.axisLeft(y));

  const line = d3.line()
    .x(d => x(d.generation))
    .y(d => y(d.value));

  const typeGroups = d3.groups(data, d => d.type);

  svg.selectAll(".type-line")
    .data(typeGroups)
    .enter()
    .append("path")
    .attr("class", "type-line")
    .attr("fill", "none")
    .attr("stroke", d => colours[d[0]] || "gray")
    .attr("stroke-width", 2)
    .attr("d", d => line(d[1]));

  // Hover circles + tooltip
  const points = svg.selectAll(".point")
    .data(data)
    .enter()
    .append("circle")
    .attr("class", "point")
    .attr("cx", d => x(d.generation))
    .attr("cy", d => y(d.value))
    .attr("r", 4)
    .attr("fill", d => colours[d.type] || "gray")
    .attr("opacity", 0.8)
    .on("mouseover", function(e, d) {
      d3.select(this).attr("r", 6);
      tooltip.style("opacity", 1)
        .html(`${d.type.toUpperCase()}<br>Gen ${d.generation}<br>Avg BST: ${d.value.toFixed(1)}`)
        .style("left", (e.pageX + 10) + "px")
        .style("top", (e.pageY - 20) + "px");
    })
    .on("mouseout", function(e, d) {
      d3.select(this).attr("r", 4);
      tooltip.style("opacity", 0);
    });
  // === Legend ===
  const legend = svg.append("g")
    .attr("class", "legend")
    .attr("transform", `translate(${innerWidth + 20}, 0)`);

  types.forEach((type, i) => {
    const g = legend.append("g")
      .attr("transform", `translate(0, ${i * 20})`);

    g.append("rect")
      .attr("width", 12)
      .attr("height", 12)
      .attr("fill", colours[type] || "gray");

    g.append("text")
      .attr("x", 18)
      .attr("y", 10)
      .text(type)
    .style("font-size", "12px");
  // === Dragon Annotation ===
  const dragonGen1 = data.find(d => d.type === "dragon" && d.generation === 1);
  if (dragonGen1) {
    const annotations = [{
      note: {
        title: "Fact",
        label: "Gen 1 had only 1 species for dragon type - Dragonite line",
        wrap: 200
      },
      connector: {
        end: "arrow",
        type: "line",
        lineType: "horizontal"
      },
      x: x(dragonGen1.generation),
      y: y(dragonGen1.value),
      dx: -80,
      dy: -40
    }];
    const makeAnn = d3.annotation().annotations(annotations);
    svg.append("g").call(makeAnn);
  }
});

}

// === Viz 3 ===

function renderViz3() {
  const { data, globalAvg } = getDeviationData(mode);

  const container = d3.select("#viz-container");
  const svg = container.append("svg")
    .attr("width", width)
    .attr("height", height)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const types = data.map(d => d.type);
  const maxCount = d3.max(data, d => Math.max(d.above, d.below));

  const y = d3.scaleBand()
    .domain(types)
    .range([0, innerHeight])
    .padding(0.2);

  const maxPercent = 100;

  const x = d3.scaleLinear()
    .domain([-maxPercent, maxPercent])
    .range([0, innerWidth]);

  // Center line = 0 deviation
  svg.append("line")
    .attr("x1", x(0))
    .attr("x2", x(0))
    .attr("y1", 0)
    .attr("y2", innerHeight)
    .attr("stroke", "black")
    .attr("stroke-width", 2)
    .attr("stroke-dasharray", "4,2");

  svg.append("g")
    .attr("transform", `translate(0,0)`)
    .call(d3.axisLeft(y));

  svg.append("g")
    .attr("transform", `translate(0,${innerHeight})`)
    .call(d3.axisBottom(x).ticks(5));

  // Bars to the right (above avg)
  svg.selectAll(".bar-above")
    .data(data)
    .enter()
    .append("rect")
    .attr("class", "bar-above")
    .attr("y", d => y(d.type))
    .attr("x", x(0))
    .attr("width", d => x(d.above) - x(0))
    .attr("height", y.bandwidth())
    .attr("fill", d => colours[d.type] || "gray")
    .on("mouseover", function(e, d) {
      tooltip.style("opacity", 1)
        .html(`${d.type.toUpperCase()}<br>Above Avg: ${d.above}`)
        .style("left", (e.pageX + 10) + "px")
        .style("top", (e.pageY - 20) + "px");
    })
    .on("mouseout", () => tooltip.style("opacity", 0));

  // Bars to the left (below avg)
  svg.selectAll(".bar-below")
    .data(data)
    .enter()
    .append("rect")
    .attr("class", "bar-below")
    .attr("y", d => y(d.type))
    .attr("x", d => x(-d.below))
    .attr("width", d => x(0) - x(-d.below))
    .attr("height", y.bandwidth())
    .attr("fill", d => colours[d.type] || "gray")
    .attr("opacity", 0.5)
    .on("mouseover", function(e, d) {
      tooltip.style("opacity", 1)
        .html(`${d.type.toUpperCase()}<br>Below Avg: ${d.below}`)
        .style("left", (e.pageX + 10) + "px")
        .style("top", (e.pageY - 20) + "px");
    })
    .on("mouseout", () => tooltip.style("opacity", 0));
  // === Legend ===
  const legend = svg.append("g")
    .attr("class", "legend")
    .attr("transform", `translate(${innerWidth + 30}, 0)`);

  data.forEach((d, i) => {
    const g = legend.append("g")
      .attr("transform", `translate(-800, ${i * 20})`);

    g.append("rect")
      .attr("width", 12)
      .attr("height", 12)
      .attr("fill", colours[d.type] || "gray");

    g.append("text")
      .attr("x", 18)
      .attr("y", 10)
      .text(d.type)
      .style("font-size", "12px");
  });
  // === Dragon Annotation ===
  const dragon = data.find(d => d.type === "dragon");
  if(mode == "standard") {
    rank = "2nd Rank"
  } else {
    rank = "3rd Rank"
  }
  if (dragon) {
    const yPos = y(dragon.type) + y.bandwidth() / 2;
    const annotations = [{
      note: {
        title: `${rank}`,
        label: `${dragon.above.toFixed(1)}% Dragons have >avg BST`
      },
      connector: { end: "arrow", type: "line" },
      x: x(dragon.above), // right end of the above bar
      y: yPos,
      dx: 60,   // adjust horizontal offset of note
      dy: -20   // adjust vertical offset of note
    }];
    const makeAnn = d3.annotation().annotations(annotations);
    svg.append("g").call(makeAnn);
  }
}

// === Viz 3 ===

function renderViz4() {
  const data = getLegendaryTypeData(mode);

  const container = d3.select("#viz-container");
  const svg = container.append("svg")
    .attr("width", width)
    .attr("height", height)
    .append("g")
    .attr("transform", `translate(${width / 2},${height / 2})`);

  const radius = Math.min(width, height) / 2 - 50;

  const pie = d3.pie().value(d => d.percent);
  const arc = d3.arc().innerRadius(0).outerRadius(radius);

  const arcs = svg.selectAll("arc")
    .data(pie(data))
    .enter()
    .append("g")
    .attr("class", "arc");

  arcs.append("path")
    .attr("d", arc)
    .attr("fill", d => colours[d.data.type] || "gray")
    .on("mouseover", function(e, d) {
      tooltip.style("opacity", 1)
        .html(`${d.data.type.toUpperCase()}<br>${d.data.percent.toFixed(1)}%`)
        .style("left", (e.pageX + 10) + "px")
        .style("top", (e.pageY - 20) + "px");
    })
    .on("mouseout", () => tooltip.style("opacity", 0))
    .style("stroke", "#fff")
    .style("stroke-width", "2px");;
    
  const legend = svg.append("g")
    .attr("class", "legend")
    .attr("transform", `translate(${-(width/2) + 20},${-(height/2) + 20})`);
  
  data.forEach((d, i) => {
    const g = legend.append("g")
      .attr("transform", `translate(0, ${i * 20})`);
  
    g.append("rect")
      .attr("width", 12)
      .attr("height", 12)
      .attr("fill", colours[d.type] || "gray");
  
    g.append("text")
      .attr("x", 18)
      .attr("y", 10)
      .text(d.type)
      .style("font-size", "12px");
  });

  // === Dragon Annotation ===
  const dragonArc = data.find(d => d.type === "dragon");
  if (dragonArc) {
    const dragonPie = pie(data).find(d => d.data.type === "dragon");
    const [cx, cy] = arc.centroid(dragonPie);

    const annotations = [{
      note: {
        title: "Legendaries",
        label: `After psychics, dragon types are among the most common, making up ${dragonArc.percent.toFixed(1)}% of all legendaries`
      },
      connector: { end: "arrow", type: "line" },
      x: cx,
      y: cy,
      dx: 150,   // offset note position
      dy: -50
    }];
    const makeAnn = d3.annotation().annotations(annotations);
    svg.append("g").call(makeAnn);
  }
}
// === Placeholder for other visualizations ===
// function renderViz2() { d3.select("#viz-container").append("p").text("Viz 2 Placeholder"); }
// function renderViz3() { d3.select("#viz-container").append("p").text("Viz 3 Placeholder"); }
// function renderViz4() { d3.select("#viz-container").append("p").text("Viz 4 Placeholder"); }