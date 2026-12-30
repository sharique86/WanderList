const element = document.getElementById("listing-map");

if (element && window.mapboxgl?.supported()) {
    const center = JSON.parse(element.dataset.coordinates);
    mapboxgl.accessToken = element.dataset.token;
    const map = new mapboxgl.Map({
        container: element,
        style: "mapbox://styles/mapbox/streets-v12",
        center,
        zoom: 10,
        scrollZoom: false,
    });
    map.addControl(new mapboxgl.NavigationControl());
    const popupContent = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = element.dataset.title;
    popupContent.append(title);
    if (element.dataset.location) {
        const location = document.createElement("div");
        location.textContent = element.dataset.location;
        popupContent.append(location);
    }
    new mapboxgl.Marker({ color: "#fe424d" })
        .setLngLat(center)
        .setPopup(new mapboxgl.Popup({ offset: 25 }).setDOMContent(popupContent))
        .addTo(map);
}
