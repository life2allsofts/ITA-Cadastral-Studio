export const SAMPLE_PYTHON_CODE = `import matplotlib.pyplot as plt

# 1. Define cluster coordinates and labels (South to North)
clusters = [
    {"name": "Accra (1–9)", "lat": 5.590, "lon": -0.182},
    {"name": "Dodowa (10–13)", "lat": 5.882, "lon": -0.093},
    {"name": "Aburi (14–15)", "lat": 5.847, "lon": -0.174},
    {"name": "Enchi (16–18)", "lat": 5.814, "lon": -2.824},
    {"name": "Asankragwa (19–21)", "lat": 5.807, "lon": -2.425},
    {"name": "Wiaso (22–24)", "lat": 6.213, "lon": -2.485},
    {"name": "Bibiani (25)", "lat": 6.456, "lon": -2.314},
    {"name": "Mim (26–27)", "lat": 6.808, "lon": -2.515},
    {"name": "Sunyani (28–31)", "lat": 7.338, "lon": -2.335},
    {"name": "Bui (32–34)", "lat": 8.141, "lon": -2.030},
]

# 2. Plot setup
fig, ax = plt.subplots(figsize=(8, 10))

for c in clusters:
    ax.plot(c["lon"], c["lat"], 'ro', markersize=8)
    ax.text(c["lon"] + 0.08, c["lat"], c["name"], fontsize=9, fontweight='bold')

ax.set_title("Figure 1: National Distribution of SMD Validation Control Points (N=34)\\n(South to North Transect)", fontsize=11)
ax.set_xlabel("Longitude (°)")
ax.set_ylabel("Latitude (°)")
ax.grid(True, linestyle="--", alpha=0.5)

# Save high-res figure for manuscript
plt.savefig("Figure1_Ghana_Validation_Map.png", dpi=300, bbox_inches="tight")
print("Map generated and saved as Figure1_Ghana_Validation_Map.png")`;

// Official Ghana Survey Department format: Northing(X) | Easting(Y) | Beacon Name
// First point is Control Point, Last point is Closure Control Point (omitted from boundary table)
export const SAMPLE_GHANA_GRID_CSV = `398265.77\t1285606.78\tSGGA 101/03/34
380331.76\t1294702.33\tSGGA G4250/24/1
380343.89\t1294800.95\tSGGA G4250/24/2
380273.25\t1294800.21\tSGGA G4250/24/3
380257.88\t1294703.7\tSGGA G4250/24/4
397904.2\t1285863.54\tSGGA 101 03 35`;

export const SAMPLE_WGS84_CSV = `id,lng,lat,label
1,-0.182,5.590,Accra Cluster (1–9)
2,-0.093,5.882,Dodowa Cluster (10–13)
3,-0.174,5.847,Aburi Cluster (14–15)
4,-2.824,5.814,Enchi Cluster (16–18)
5,-2.425,5.807,Asankragwa Cluster (19–21)
6,-2.485,6.213,Wiaso Cluster (22–24)
7,-2.314,6.456,Bibiani Cluster (25)
8,-2.515,6.808,Mim Cluster (26–27)
9,-2.335,7.338,Sunyani Cluster (28–31)
10,-2.030,8.141,Bui Cluster (32–34)`;

export const SAMPLE_KML = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Ghana Validation Control Points (KML)</name>
    <description>Sample KML export for Google Earth</description>
    <Placemark>
      <name>Accra Central (Point 1)</name>
      <Point>
        <coordinates>-0.182,5.590,0</coordinates>
      </Point>
    </Placemark>
    <Placemark>
      <name>Dodowa Pillar (Point 10)</name>
      <Point>
        <coordinates>-0.093,5.882,0</coordinates>
      </Point>
    </Placemark>
    <Placemark>
      <name>Bui Hydro Station (Point 32)</name>
      <Point>
        <coordinates>-2.030,8.141,0</coordinates>
      </Point>
    </Placemark>
  </Document>
</kml>`;
