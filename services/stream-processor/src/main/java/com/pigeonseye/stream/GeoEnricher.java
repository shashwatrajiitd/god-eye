package com.pigeonseye.stream;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.uber.h3core.H3Core;
import org.apache.flink.api.common.functions.MapFunction;

import java.io.IOException;

/**
 * MapFunction that enriches a GeoJSON Feature JSON string with an H3 cell index
 * (resolution 7) derived from the feature's point coordinates.
 */
public class GeoEnricher implements MapFunction<String, String> {

    private static final int H3_RESOLUTION = 7;

    private transient H3Core h3;

    private H3Core getH3() throws IOException {
        if (h3 == null) {
            h3 = H3Core.newInstance();
        }
        return h3;
    }

    @Override
    public String map(String value) throws Exception {
        JsonObject feature = JsonParser.parseString(value).getAsJsonObject();

        JsonObject geometry = feature.getAsJsonObject("geometry");
        if (geometry == null) {
            return value;
        }

        JsonArray coordinates = geometry.getAsJsonArray("coordinates");
        if (coordinates == null || coordinates.size() < 2) {
            return value;
        }

        double lon = coordinates.get(0).getAsDouble();
        double lat = coordinates.get(1).getAsDouble();

        long h3Cell = getH3().latLngToCell(lat, lon, H3_RESOLUTION);
        String h3Index = Long.toHexString(h3Cell);

        JsonObject properties = feature.getAsJsonObject("properties");
        if (properties == null) {
            properties = new JsonObject();
            feature.add("properties", properties);
        }
        properties.addProperty("h3_cell", h3Index);

        return feature.toString();
    }
}
