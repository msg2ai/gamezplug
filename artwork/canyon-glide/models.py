# Canyon Glide's glider, made in Blender by script (Blender 4.1 or newer; written with 5.3):
#
#   blender --background --python artwork/canyon-glide/models.py
#
# It writes glider.obj + glider.mtl (colours as materials) beside this file. `npm run models -- canyon-glide` then
# packs them into games/canyon-glide/data.txt, where the game reads them with kit.three.obj. In Blender the nose
# points along +Y and the top along +Z; in the game that is away from the camera and up.
import math
import os

import bpy
import bmesh  # after bpy: it is part of it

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


def solid(name, points, mat):
    """The smallest solid that holds the points: a wing panel, a fin."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    for p in points:
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def loft(name, sections, sides, mat):
    """A body drawn through rings: each section is (y, half width, half height, z of its middle)."""
    verts, faces = [], []
    for y, w, h, z in sections:
        for k in range(sides):
            a = math.pi * 2 * k / sides + math.pi / sides
            verts.append((math.cos(a) * w, y, z + math.sin(a) * h))
    for s in range(len(sections) - 1):
        for k in range(sides):
            a, b = s * sides + k, s * sides + (k + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(sides)))
    faces.append(tuple(range(len(verts) - sides, len(verts))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def join(name, parts):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    obj.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(32))
    return obj


def export(obj, file):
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
        export_colors=False,
        export_materials=True,
        forward_axis="NEGATIVE_Z",
        up_axis="Y",
    )


def glider():
    hull = material("hull", "#f6f1e6")
    wing = material("wing", "#dbe6f4")
    flame = material("flame", "#ff5a36")
    glass = material("glass", "#4fd8f2")
    dark = material("dark", "#27324f")
    jet = material("jet", "#9af6ff")
    parts = []
    # The body: a long drop, sharp at the nose, with a flat belly.
    parts.append(loft("body", [
        (1.08, 0.012, 0.01, 0.0),
        (0.82, 0.075, 0.055, 0.005),
        (0.42, 0.15, 0.105, 0.02),
        (-0.1, 0.17, 0.115, 0.03),
        (-0.62, 0.115, 0.085, 0.035),
        (-0.92, 0.07, 0.06, 0.04),
    ], 8, hull))
    # The engine: a dark ring at the tail and the light inside it.
    parts.append(loft("nozzle", [(-0.9, 0.085, 0.075, 0.04), (-1.02, 0.07, 0.062, 0.04)], 8, dark))
    parts.append(loft("light", [(-1.0, 0.05, 0.044, 0.04), (-1.035, 0.03, 0.026, 0.04)], 8, jet))
    # The canopy, a low bubble of glass behind the nose.
    parts.append(loft("canopy", [
        (0.6, 0.02, 0.012, 0.085),
        (0.46, 0.075, 0.05, 0.125),
        (0.22, 0.085, 0.06, 0.15),
        (0.02, 0.05, 0.035, 0.145),
        (-0.06, 0.012, 0.01, 0.13),
    ], 8, glass))
    for side in (-1, 1):
        # A swept wing in two panels (the outer one in the glider's colour), lifting a little towards the tip.
        def at(x, y, z):
            return (side * x, y, z)
        parts.append(solid("wing", [
            at(0.1, 0.5, 0.0), at(0.1, 0.5, 0.05), at(0.1, -0.55, 0.0), at(0.1, -0.55, 0.045),
            at(0.78, -0.12, 0.05), at(0.78, -0.12, 0.078), at(0.78, -0.66, 0.052), at(0.78, -0.66, 0.074),
        ], wing))
        parts.append(solid("tip", [
            at(0.78, -0.12, 0.05), at(0.78, -0.12, 0.078), at(0.78, -0.66, 0.052), at(0.78, -0.66, 0.074),
            at(1.14, -0.5, 0.085), at(1.14, -0.5, 0.1), at(1.14, -0.78, 0.086), at(1.14, -0.78, 0.098),
        ], flame))
        # A small fin standing on each wing tip.
        parts.append(solid("winglet", [
            at(1.14, -0.52, 0.09), at(1.14, -0.78, 0.09), at(1.17, -0.52, 0.09), at(1.17, -0.78, 0.09),
            at(1.2, -0.7, 0.3), at(1.2, -0.84, 0.3), at(1.22, -0.7, 0.3), at(1.22, -0.84, 0.3),
        ], dark))
        # A small tail plane.
        parts.append(solid("tail", [
            at(0.05, -0.62, 0.05), at(0.05, -0.62, 0.075), at(0.05, -0.95, 0.05), at(0.05, -0.95, 0.07),
            at(0.42, -0.86, 0.07), at(0.42, -0.86, 0.082), at(0.42, -1.02, 0.07), at(0.42, -1.02, 0.08),
        ], wing))
    # The fin on its back.
    parts.append(solid("fin", [
        (-0.018, -0.42, 0.1), (0.018, -0.42, 0.1), (-0.018, -0.93, 0.08), (0.018, -0.93, 0.08),
        (-0.008, -0.86, 0.4), (0.008, -0.86, 0.4), (-0.008, -1.04, 0.4), (0.008, -1.04, 0.4),
    ], flame))
    return join("Glider", parts)


bpy.ops.wm.read_factory_settings(use_empty=True)
export(glider(), "glider.obj")
print("blender", bpy.app.version_string, "wrote glider.obj and glider.mtl")
