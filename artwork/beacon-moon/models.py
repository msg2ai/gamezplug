# Beacon Moon's two models, made in Blender by script (Blender 4.1 or newer; written with 5.3):
#
#   blender --background --python artwork/beacon-moon/models.py
#
# It writes lander.obj + lander.mtl (colours as materials) and pine.obj (colours painted on the points) beside this
# file. `npm run models -- beacon-moon` then packs them into games/beacon-moon/data.txt, where the game reads them
# with kit.three.obj. Anything modelled by hand in Blender and saved with File > Export > Wavefront (.obj) works the
# same way.
import math
import os

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))


def linear(hex_colour):
    """A colour as picked (#rrggbb) in the numbers Blender keeps."""
    out = []
    for k in (1, 3, 5):
        v = int(hex_colour[k:k + 2], 16) / 255
        out.append(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4)
    return out


def material(name, hex_colour):
    mat = bpy.data.materials.new(name)
    rgba = (*linear(hex_colour), 1.0)
    mat.diffuse_color = rgba
    try:
        mat.use_nodes = True
    except Exception:
        pass
    node = mat.node_tree.nodes.get("Principled BSDF") if mat.node_tree else None
    if node:
        node.inputs["Base Color"].default_value = rgba
    return mat


def paint(obj, mat):
    obj.data.materials.append(mat)
    return obj


def last():
    return bpy.context.active_object


def rod(a, b, radius, sides):
    """A thin cylinder from one point to another."""
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=(b - a).length, location=(a + b) / 2)
    obj = last()
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Vector((0, 0, 1)).rotation_difference((b - a).normalized())
    return obj


def join(name, parts, smooth):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = last()
    obj.name = name
    obj.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if smooth:
        bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    else:
        bpy.ops.object.shade_flat()
    return obj


def export(obj, file, colours):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.wm.obj_export(
        filepath=os.path.join(HERE, file),
        export_selected_objects=True,
        apply_modifiers=True,
        export_triangulated_mesh=True,
        export_normals=True,
        export_uv=False,
        export_colors=colours,
        export_materials=not colours,
        forward_axis="NEGATIVE_Z",
        up_axis="Y",
    )


def lander():
    hull = material("hull", "#e4e8f2")
    glass = material("glass", "#6fd0ff")
    band = material("band", "#e8553f")
    dark = material("engine", "#3a4154")
    leg = material("leg", "#8d97ad")
    gold = material("pad", "#f2b84b")
    parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.55, depth=0.7, location=(0, 0, 0.95))
    parts.append(paint(last(), hull))
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.55, radius2=0.24, depth=0.45, location=(0, 0, 1.525))
    parts.append(paint(last(), hull))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6, radius=0.25, location=(0, 0, 1.75))
    parts.append(paint(last(), glass))
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.44, radius2=0.22, depth=0.3, location=(0, 0, 0.45))
    parts.append(paint(last(), dark))
    bpy.ops.mesh.primitive_torus_add(major_segments=16, minor_segments=6, major_radius=0.56, minor_radius=0.055, location=(0, 0, 0.72))
    parts.append(paint(last(), band))
    bpy.ops.mesh.primitive_torus_add(major_segments=16, minor_segments=6, major_radius=0.56, minor_radius=0.04, location=(0, 0, 1.28))
    parts.append(paint(last(), gold))
    # The round window, on the front (Blender's front looks at -Y), and its rim.
    parts.append(paint(rod((0, -0.5, 1.02), (0, -0.6, 1.02), 0.17, 12), glass))
    parts.append(paint(rod((0, -0.5, 1.02), (0, -0.575, 1.02), 0.21, 12), gold))
    # Four legs with a strut each, and a pad under every one.
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        cx, cy = math.cos(a), math.sin(a)
        parts.append(paint(rod((cx * 0.5, cy * 0.5, 0.72), (cx * 0.98, cy * 0.98, 0.06), 0.04, 6), leg))
        parts.append(paint(rod((cx * 0.4, cy * 0.4, 0.42), (cx * 0.78, cy * 0.78, 0.36), 0.025, 5), leg))
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.15, depth=0.06, location=(cx * 0.98, cy * 0.98, 0.03))
        parts.append(paint(last(), gold))
    # An antenna with a red tip.
    parts.append(paint(rod((0.3, 0.2, 1.5), (0.42, 0.28, 2.15), 0.018, 5), leg))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=4, radius=0.06, location=(0.42, 0.28, 2.17))
    parts.append(paint(last(), band))
    return join("Lander", parts, True)


def pine():
    parts = []
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.07, depth=0.5, location=(0, 0, 0.25))
    parts.append(last())
    for radius, depth, z in ((0.44, 0.62, 0.66), (0.34, 0.52, 1.0), (0.23, 0.46, 1.32)):
        bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=radius, radius2=0, depth=depth, location=(0, 0, z), rotation=(0, 0, z * 2.1))
        parts.append(last())
    obj = join("Pine", parts, False)
    # Colours painted on the points: a brown trunk, and needles that go from deep green underneath to pale at the tips.
    col = obj.data.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="POINT")
    low, tip, wood = linear("#2c8a66"), linear("#a8ecae"), linear("#7a5a48")
    for i, v in enumerate(obj.data.vertices):
        r = math.hypot(v.co.x, v.co.y)
        if v.co.z < 0.52 and r < 0.1:
            c = wood
        else:
            k = max(0.0, min(1.0, 1 - r / 0.44)) ** 0.8
            c = [low[j] + (tip[j] - low[j]) * k for j in range(3)]
        col.data[i].color = (*c, 1.0)
    obj.data.color_attributes.active_color = col
    return obj


bpy.ops.wm.read_factory_settings(use_empty=True)
export(lander(), "lander.obj", False)
bpy.ops.wm.read_factory_settings(use_empty=True)
export(pine(), "pine.obj", True)
print("blender", bpy.app.version_string, "wrote lander.obj, lander.mtl and pine.obj")
