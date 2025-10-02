// Dimensions
const margin = { top: 60, right: 30, bottom: 100, left: 100 };
const width = 900 - margin.left - margin.right;
const height = 500 - margin.top - margin.bottom;

// Création du SVG
const svg = d3.select("#chart")
  .append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom);

const g = svg.append("g")
  .attr("transform", `translate(${margin.left},${margin.top})`);

// Éléments DOM
const yearDisplay = d3.select("#year-display");
const playBtn = d3.select("#play-btn");
const pauseBtn = d3.select("#pause-btn");

// Variables globales
let data = [];
let currentYear = 1970;
let animationId = null;
const years = d3.range(1970, 2023); // 1970 à 2022 inclus
let isPlaying = false;

// Charger les données
d3.csv("./world-population.csv").then(rawData => {
  // Nettoyer et convertir toutes les colonnes d'année en nombres
  const yearColumns = ["1970", "1980", "1990", "2000", "2010", "2015", "2020", "2022"];

  rawData.forEach(d => {
    yearColumns.forEach(year => {
      d[`${year} Population`] = +d[`${year} Population`];
    });
  });

  data = rawData;

  // Initialiser avec 1970
  updateChart(1970);

  // Événements boutons
  playBtn.on("click", startAnimation);
  pauseBtn.on("click", pauseAnimation);
});

// Fonction pour obtenir les top 10 pour une année donnée
function getTop10(year) {
  // Interpoler si nécessaire (mais ici on utilise les années disponibles)
  const col = `${year} Population`;
  return data
    .filter(d => !isNaN(d[col]) && d[col] > 0)
    .sort((a, b) => d3.descending(a[col], b[col]))
    .slice(0, 10)
    .map(d => ({ ...d, population: d[col], year }));
}

// Mettre à jour le graphique pour une année
function updateChart(year) {
  const top10 = getTop10(year);
  const maxPop = d3.max(top10, d => d.population);

  // Échelles
  const x = d3.scaleBand()
    .domain(top10.map(d => d["Country/Territory"]))
    .range([0, width])
    .padding(0.2);

  const y = d3.scaleLinear()
    .domain([0, maxPop]).nice()
    .range([height, 0]);

  // Mettre à jour l'axe X
  const xAxis = g.selectAll(".axis-x").empty()
    ? g.append("g").attr("class", "axis axis-x")
    : g.select(".axis-x");

  xAxis
    .attr("transform", `translate(0,${height})`)
    .call(d3.axisBottom(x))
    .selectAll("text")
      .style("text-anchor", "end")
      .attr("dx", "-.8em")
      .attr("dy", ".15em")
      .attr("transform", "rotate(-45)");

  // Mettre à jour l'axe Y
  const yAxis = g.selectAll(".axis-y").empty()
    ? g.append("g").attr("class", "axis axis-y")
    : g.select(".axis-y");

 yAxis.call(d3.axisLeft(y).tickFormat(d => d3.format(".2s")(d).replace("G", "B")));

  // Joindre les données aux barres
  const bars = g.selectAll(".bar")
    .data(top10, d => d["Country/Territory"]);

  // Entrée
  bars.enter()
    .append("rect")
    .attr("class", "bar")
    .attr("x", d => x(d["Country/Territory"]))
    .attr("width", x.bandwidth())
    .attr("y", height)
    .attr("height", 0)
    .merge(bars)
    .transition().duration(750)
    .attr("x", d => x(d["Country/Territory"]))
    .attr("width", x.bandwidth())
    .attr("y", d => y(d.population))
    .attr("height", d => height - y(d.population));

  // Sortie
  bars.exit()
    .transition().duration(750)
    .attr("y", height)
    .attr("height", 0)
    .remove();

  // Mettre à jour le titre de l'année
  yearDisplay.text(year);

  // Mettre à jour les tooltips
  g.selectAll(".bar").each(function(d) {
    d3.select(this).select("title").remove();
    d3.select(this)
      .append("title")
      .text(`${d["Country/Territory"]}: ${d3.format(",")(d.population)}`);
  });
}

// Animation
function animate() {
  if (!isPlaying) return;

  const index = years.indexOf(currentYear);
  if (index < years.length - 1) {
    currentYear = years[index + 1];
    updateChart(currentYear);
    animationId = setTimeout(animate, 800); // 800ms par étape
  } else {
    pauseAnimation();
  }
}

function startAnimation() {
  if (isPlaying) return;
  isPlaying = true;
  playBtn.property("disabled", true);
  pauseBtn.property("disabled", false);
  animate();
}

function pauseAnimation() {
  isPlaying = false;
  if (animationId) clearTimeout(animationId);
  playBtn.property("disabled", false);
  pauseBtn.property("disabled", true);
}