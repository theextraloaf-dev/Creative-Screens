"""Where the lime sheet lies on the van and hangs on the flagpole, and the gift box it wraps, for the scripts that need no Blender. Metres."""

VAN_X0, VAN_X1 = -2.33, 0.17  # along the van, back to front
VAN_Z0 = 0.50  # its bottom edge
VAN_W = VAN_X1 - VAN_X0
V0, V1 = 0.40, 1.50  # the stretch of artwork that is cut off (the artwork repeats every 1.0)

FLAG = (-1.42, 1.90, 2.90, 1.74)  # x of the pole's edge, bottom z, width when flat, height
FLAG_DROOP = 0.20  # how far its free lower corner hangs below that at most

WALL = (-1.8, 0.52, 0.42, 3.6, 2.16)  # the screen in the exhibition booth's back wall: x, y, bottom z, width, height

BOX = (1.5, 0.9, 0.82)  # the gift box: width, height with its lid, depth
BOX_OPEN = 0.66  # its height without the lid
