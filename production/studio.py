"""Lighting and editorial plates, for use within tower.py."""

import sys
from math import radians

import bpy
from mathutils import Vector as V


def prepare_studio(scene, mats, root, scratch):
    """Create the studio lights, plate cameras and render the requested views."""
    lamp, beacon, glass, blue_glass = "Lamp", "Beacon", "Glass", "Glint"
    red, white = "Enamel", "Porcelain"
    # The web file omits these sub-pixel highlights and surface irregularities.
    for material in mats.values():
        if material.name in [beacon, lamp]:
            continue
        node = material.node_tree.nodes
        link = material.node_tree.links.new
        bs = node.get("Principled BSDF")
        glass = material.name in [glass, blue_glass]
        if glass:
            bs.inputs["Metallic"].default_value = 0.72
            bs.inputs["Coat Weight"].default_value = 0.48
            bs.inputs["Coat Roughness"].default_value = 0.075
        else:
            tex = node.new("ShaderNodeTexCoord")
            tex.location = (-1040, -80)
            noise = node.new("ShaderNodeTexNoise")
            noise.location = (-825, -80)
            noise.inputs["Scale"].default_value = 23
            noise.inputs["Detail"].default_value = 3
            bump = node.new("ShaderNodeBump")
            bump.location = (-490, -200)
            bump.inputs["Strength"].default_value = 0.18
            bump.inputs["Distance"].default_value = 0.004
            link(tex.outputs["Object"], noise.inputs["Vector"])
            link(noise.outputs["Fac"], bump.inputs["Height"])
            link(bump.outputs["Normal"], bs.inputs["Normal"])
            if material.name in [red, white, "Oxide"]:
                bs.inputs["Coat Weight"].default_value = 0.26
                bs.inputs["Coat Roughness"].default_value = 0.29
    for obj in list(scene.objects):
        if obj.type != "MESH" or obj.name.startswith(
            ("Mast", "Stairs", "Lift", "Arrays")
        ):
            continue
        mod = obj.modifiers.new("Rolled edges • studio only", "BEVEL")
        mod.width = 0.009 if obj.name.startswith(("MainDeck", "FootTown")) else 0.006
        mod.segments = 2
        mod.harden_normals = True

    def camera(name, loc, target, lens, ortho=None):
        cam = bpy.data.cameras.new(name)
        cam.lens = lens
        cam.clip_end = 4000
        cam.clip_start = 0.12
        if ortho:
            cam.type = "ORTHO"
            cam.ortho_scale = ortho
        obj = bpy.data.objects.new(name, cam)
        scene.collection.objects.link(obj)
        obj.location = loc
        obj.rotation_euler = (V(target) - V(loc)).to_track_quat("-Z", "Y").to_euler()
        return obj

    shots = {
        "profile": (
            camera("Profile", (206, -571, 165), (0, 0, 165), 65, 381),
            1560,
            2880,
        ),
        "arch": (
            camera("Under the arch", (18, -54, 6.1), (0, -15, 50), 28),
            2560,
            1920,
        ),
        "deck": (camera("Main deck", (41, -56, 145), (0, 0, 117), 50), 2400, 2400),
        "crown": (camera("Crown", (31, -50, 240), (0, 0, 236), 44), 1750, 2480),
        "joint": (
            camera("Gusset", (-38, -42, 16.2), (-31.5, -31.6, 26.1), 48),
            2400,
            1600,
        ),
    }
    scene.camera = shots["profile"][0]
    world = bpy.data.worlds.new("Paper studio")
    scene.world = world
    world.use_nodes = True
    wn = world.node_tree.nodes
    wl = world.node_tree.links.new
    bg = wn.get("Background")
    coords = wn.new("ShaderNodeTexCoord")
    coords.location = (-980, 80)
    split = wn.new("ShaderNodeSeparateXYZ")
    split.location = (-760, 80)
    ramp = wn.new("ShaderNodeValToRGB")
    ramp.location = (-420, 80)
    ramp.color_ramp.elements[0].color = (0.92, 0.95, 1, 1)
    ramp.color_ramp.elements[1].color = (0.028, 0.17, 0.56, 1)
    ramp.color_ramp.elements.new(0.45).color = (0.21, 0.47, 0.95, 1)
    wl(coords.outputs["Normal"], split.inputs[0])
    flip = wn.new("ShaderNodeMath")
    flip.operation = "MULTIPLY"
    flip.inputs[1].default_value = -1
    flip.location = (-600, 80)
    wl(split.outputs[2], flip.inputs[0])
    wl(flip.outputs[0], ramp.inputs[0])
    wl(ramp.outputs[0], bg.inputs[0])
    world.node_tree.nodes.get("Background").inputs[1].default_value = 0.73
    for i, (power, ang, x, y, col) in enumerate(
        [(4.9, 4, 44, -39, (1, 0.865, 0.69)), (2.37, 16, -65, 15, (1, 0.91, 0.75))]
    ):
        sun = bpy.data.lights.new("Key" if i == 0 else "Rim", "SUN")
        sun.energy = power
        sun.angle = radians(ang)
        sun.color = col
        obj = bpy.data.objects.new(sun.name, sun)
        scene.collection.objects.link(obj)
        obj.rotation_euler = (radians(x), radians(y), radians(-10))
        obj.location = (0, -100, 304)
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.film_transparent = True
    # Deliverable image metadata must not include the workstation's file path.
    scene.render.use_stamp_filename = False
    scene.render.use_stamp_note = False
    scene.render.use_stamp_date = False
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.cycles.samples = 28
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.render.resolution_x, scene.render.resolution_y = shots["profile"][1:]
    scene.render.filepath = "//renders/profile.png"
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type == "FILE_BROWSER" and space.params:
                    # Blender stores this UI field including the previous user's
                    # home directory. Clear the entire fixed-width field first.
                    space.params.directory = b"/" * 240
                    space.params.directory = b"//"
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.clip_end = 5000
                view.region_3d.view_distance = 390
                view.region_3d.view_location = (0, 0, 159)
                view.overlay.show_overlays = False
                view.shading.color_type = "MATERIAL"
                view.shading.show_cavity = True
    bpy.ops.wm.save_as_mainfile(
        filepath=str(root / "production/Tokyo-Tower.blend"), compress=True
    )
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    draft = "--draft" in args
    for name in args:
        if name not in shots:
            continue
        scene.camera, scene.render.resolution_x, scene.render.resolution_y = shots[name]
        scene.render.resolution_percentage = 32 if draft else 100
        scene.cycles.samples = 5 if draft else 20
        scene.render.film_transparent = name not in ("arch", "joint")
        scene.render.filepath = str(
            (scratch if draft else root / "production/renders") / (name + ".png")
        )
        bpy.ops.render.render(write_still=True)
