#version 300 es
precision highp float;

uniform vec2 resolution;
uniform vec2 outline[VERTICES];
uniform vec3 accent;
uniform float pitch;
uniform float phase;
out vec4 fragment;

// Project the existing logo and find both its rim and the nearest extruded side.
vec3 relief(vec2 p) {
    float edge = 2.0;
    float depth = 2.0;
    float normal = 0.0;
    bool inside = false;
    vec2 a = outline[VERTICES - 1];
    for (int i = 0; i < VERTICES; i++) {
        vec2 b = outline[i];
        vec2 v = b - a;
        vec2 w = p - a;
        vec2 nearest = w - v * clamp(dot(w, v) / dot(v, v), 0.0, 1.0);
        edge = min(edge, dot(nearest, nearest));
        if ((p.x < a.x) != (p.x < b.x)) {
            float h = (w.y - w.x * v.y / v.x) / 0.115;
            if (h >= 0.0) {
                inside = !inside;
                if (h < depth) {
                    depth = h;
                    normal = normalize(v).y;
                }
            }
        }
        a = b;
    }
    return vec3(sqrt(edge) * (inside ? -1.0 : 1.0), depth, normal);
}

void main() {
    vec2 uv = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / resolution;
    float aspect = resolution.x / resolution.y;
    float portrait = 1.0 - smoothstep(0.7, 1.35, aspect);
    vec2 center = vec2(0.52, 0.405 - 0.09 * portrait);
    float angle = 0.47 + 0.085 * sin(phase);
    mat2 rotation = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
    vec2 p = rotation * ((uv - center) * resolution / max(resolution.x, resolution.y * 0.85));
    p = p * vec2(1.05, 1.24) + vec2(-0.035 + 0.032 * sin(phase), 0.035 * cos(phase));
    vec3 shape = relief(p);

    float d = shape.x;
    float aa = max(fwidth(d), 0.0005);
    float face = 1.0 - smoothstep(-aa, aa, d);
    float side = 1.0 - smoothstep(0.985, 1.015, shape.y);
    float z = p.x + p.y;
    float b = p.x - p.y;
    float wave = 0.5 + 0.5 * cos(13.0 * z - 2.0 * phase + 1.2 * sin(6.0 * b + phase));
    float beam = 0.5 + 0.5 * cos(10.0 * b + phase + 0.8 * sin(6.0 * z + phase));
    float rim = exp(-abs(d) * 66.0);
    float sweep = pow(wave, 8.0);
    float gleam = pow(beam, 6.0);
    float reflection = 0.5 + 0.5 * cos(35.0 * z - 2.0 * phase);
    float bevel = pow(0.5 + 0.5 * cos(17.0 * z + 2.0 * phase), 4.0);

    // Cross the face with one light and reflect a second along the extrusion.
    float metal = (0.36 + 0.19 * shape.z + 0.5 * gleam) * (0.32 + 0.68 * shape.y);
    metal += 0.24 * pow(reflection, 8.0) + 0.22 * sweep;
    float background = 0.045 + 0.23 * wave + 0.28 * pow(reflection, 14.0);
    float light = mix(background, metal, side);
    light = mix(light, 0.115 + 0.48 * gleam + 0.32 * sweep + 0.2 * rim, face);

    // Vary aperture and luminosity independently to keep the grid still.
    vec2 cell = gl_FragCoord.xy / pitch;
    cell.x += 0.5 * mod(floor(cell.y), 2.0);
    float radius = 0.16 + 0.24 * light + 0.065 * sweep;
    float pixel = 0.65 / pitch;
    float dots = 1.0 - smoothstep(radius - pixel, radius + pixel, length(fract(cell) - 0.5));
    float plate = mix(0.16, 0.72, side) * (1.0 - face);
    float intensity = light * (0.14 + plate + dots * (1.1 - plate));
    float glow = rim * (0.32 + 0.85 * bevel) + exp(-abs(d) * 23.0) * 0.4 * sweep;
    float line = exp(-abs(d) * 360.0);
    float specular = line * (0.14 + 0.85 * bevel) + rim * bevel * 0.32;
    specular += 0.35 * dots * gleam * sweep + side * (1.0 - face) * 0.25 * pow(reflection, 12.0);
    vec3 color = accent * (intensity + glow + line) + vec3(specular);
    color *= 1.0 - 0.33 * smoothstep(0.55, 1.0, uv.y);
    fragment = vec4(color, 1.0);
}
