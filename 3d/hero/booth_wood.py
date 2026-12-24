"""The booth's two woods, made of noise so that no photo of wood is needed: oak veneer, and a floor of oak planks."""

import bpy
from studio import lin, mat

Material = bpy.types.Material
Nodes = bpy.types.NodeTree

LIGHT, DARK = "#dcc19a", "#bd966a"


def _grain(nt: Nodes, along: int) -> bpy.types.NodeSocket:
    """Streaks that run along one axis (0, 1, 2), shifted from piece to piece so that no two look the same."""
    new, link = nt.nodes.new, nt.links.new
    place, info = new("ShaderNodeTexCoord"), new("ShaderNodeObjectInfo")
    shift, stretch, noise = new("ShaderNodeVectorMath"), new("ShaderNodeVectorMath"), new("ShaderNodeTexNoise")
    stretch.operation = "MULTIPLY"
    stretch.inputs[1].default_value = [1.1 if i == along else 26 for i in range(3)]
    noise.inputs["Scale"].default_value = 1.0
    noise.inputs["Detail"].default_value = 7
    noise.inputs["Distortion"].default_value = 0.35
    link(place.outputs["Object"], shift.inputs[0])
    link(info.outputs["Random"], shift.inputs[1])
    link(shift.outputs[0], stretch.inputs[0])
    link(stretch.outputs[0], noise.inputs["Vector"])
    return noise.outputs[0]


def _tones(nt: Nodes, amount: bpy.types.NodeSocket, light: str, dark: str) -> bpy.types.NodeSocket:
    """From the dark tone to the light one, as the grain says."""
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    low, high = ramp.color_ramp.elements
    low.position, high.position = 0.30, 0.66
    low.color, high.color = lin(dark), lin(light)
    nt.links.new(amount, ramp.inputs[0])
    return ramp.outputs[0]


def oak(name: str, along: int = 2) -> Material:
    """Veneer, its grain along one axis."""
    m = mat(name, LIGHT, 0.46, coat=0.12)
    nt = m.node_tree
    nt.links.new(_tones(nt, _grain(nt, along), LIGHT, DARK), nt.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def planks(name: str) -> Material:
    """Floorboards from left to right, each its own shade, with a fine dark joint."""
    m = mat(name, LIGHT, 0.38, coat=0.25)
    nt = m.node_tree
    new, link = nt.nodes.new, nt.links.new
    place, boards, both = new("ShaderNodeTexCoord"), new("ShaderNodeTexBrick"), new("ShaderNodeMix")
    boards.offset, boards.offset_frequency = 0.37, 2
    settings = {"Scale": 1, "Mortar Size": 0.0022, "Mortar Smooth": 0.2, "Bias": 0, "Brick Width": 1.25, "Row Height": 0.145}
    for key, value in settings.items():
        boards.inputs[key].default_value = value
    boards.inputs["Color1"].default_value = lin("#ffffff")
    boards.inputs["Color2"].default_value = lin("#dfd0bc")
    boards.inputs["Mortar"].default_value = lin("#6a5238")
    both.data_type, both.blend_type = "RGBA", "MULTIPLY"
    both.inputs[0].default_value = 1
    link(place.outputs["Object"], boards.inputs["Vector"])
    link(_tones(nt, _grain(nt, 0), "#e2c9a4", "#c8a57a"), both.inputs[6])
    link(boards.outputs[0], both.inputs[7])
    link(both.outputs[2], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return m
