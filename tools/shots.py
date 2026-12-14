"""Motion script for LTX Video. Film inputs are the approved full-frame source plates."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Shot:
    name: str
    first: str
    prompt: str


NEGATIVE = (
    "blurry, unfocused, jitter, jump cuts, dissolves, time lapse, camera shake, "
    "distorted faces, moving lips, extra limbs, malformed hands, warping walls, "
    "cartoon, CGI, frame borders, words, subtitles, captions, watermark"
)
scenes = {
    "xiao_1_loop": Shot(
        "xiao_1_loop",
        "xiao_1_day",
        "A gust of strong wind suddenly blows through the dense green bamboo on both sides of a damp stone path. Glossy bamboo leaves sway back and forth in the foreground. Flickering leaf shadows dance softly on white plaster and across wet stones. Leaves whip and bend in the wind, raindrops drip off the branches. Static camera. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "xiao_2_loop": Shot(
        "xiao_2_loop",
        "xiao_2_day",
        "A sparkling brook pours vigorously over mossy stones in the lower left. White droplets splash, clear water ripples and flows across the foreground. A small bamboo bird cage swings slightly under the right hand eaves, pear blossom twigs and green leaves stir in the breeze. A wooden study stands in the distance. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "xiao_3_loop": Shot(
        "xiao_3_loop",
        "xiao_3_day",
        "In close view bamboo branches move back and forth in the wind. Their shadows sway gracefully across the translucent pale green silk of old wooden lattice windows. Through the square opening at the center, a distant girl quietly reads, gently shifting one page of her book. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "xiao_4_day_loop": Shot(
        "xiao_4_day_loop",
        "xiao_4_day",
        "Static tripod. Fixed camera. Outside the window green bamboo leaves sway very slightly in the breeze. The reader and her book remain perfectly still. Detailed live action natural light. No camera motion.",
    ),
    "xiao_4_night_loop": Shot(
        "xiao_4_night_loop",
        "xiao_4_night",
        "Static tripod. Fixed camera. Cool steady rain falls beyond the window, a small warm candle flickers inside a translucent lamp. The reader and her book remain absolutely still. Detailed live action natural light. No camera motion.",
    ),
    "yi_1_loop": Shot(
        "yi_1_loop",
        "yi_1_day",
        "A gentle breeze sways long green weeping willow branches in front of a sunlit white plaster wall and an old vermilion gate. Shadows of willow leaves sweep across the wall. Beyond the gate, a garden rockery remains still. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "yi_2_loop": Shot(
        "yi_2_loop",
        "yi_2_day",
        "The wind gently rustles broad glossy green banana leaves on the right. Tiny pink crabapple petals drift gently down from the flowering tree on the left and land on the paving stones. The red columns of the courtyard remain still in the sunshine. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "yi_3_loop": Shot(
        "yi_3_loop",
        "yi_3_day",
        "At the left edge of frame a long red gauze curtain blows outwards in a strong gust of wind and sways back, billowing and fluttering in the breeze. The thin transparent cloth ripples with the movement of the air. Sunlit dust floats in the air between old carved wooden shelves. A distant boy in red is standing still. Static camera. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "yi_4_day_loop": Shot(
        "yi_4_day_loop",
        "yi_4_day",
        "Static tripod. Fixed camera. Filtered spring light trembles on gauze and flowering crabapple reflected in a mirror. Absolutely stationary subject and his reflection. Detailed live action natural light. No camera motion.",
    ),
    "yi_4_night_loop": Shot(
        "yi_4_night_loop",
        "yi_4_night",
        "Static tripod. Fixed camera. Two red candle flames flicker softly in the night, gentle warm halos on the gauze bed curtain. The boy and his reflection stay completely still. Detailed live action natural light. No camera motion.",
    ),
    "heng_1_loop": Shot(
        "heng_1_loop",
        "heng_1_day",
        "The plants move in the wind. A gust of strong wind suddenly blows through dense green leaves hanging over the rocks. Leaves sway back and forth in the foreground, branches shake, and a few leaves fall slowly past the camera. Wind ripples through the foliage. The leafy shadows dance across the mossy stones in the flickering sunlight. Static camera. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "heng_2_loop": Shot(
        "heng_2_loop",
        "heng_2_day",
        "Waves of breeze run through dense hanging green vines. Strands of ivy and herbs along the eaves of a plain wooden residence sway gently, shifting their intricate shadows over the matte flagstones and pebble paving. Daylight is soft and clear. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "heng_3_loop": Shot(
        "heng_3_loop",
        "heng_3_day",
        "A soft blue cloth curtain stirs gently in a breeze at the opening of a timber lattice doorway. A girl sits still far inside the simple white room. Dappled light moves across the threshold. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "heng_4_day_loop": Shot(
        "heng_4_day_loop",
        "heng_4_day",
        "A serene Chinese girl with a gold pendant sits at a desk in a quiet white room reading. Her lips stay closed and her gaze is steady. She breathes gently, eyes lowered to the book. Daylight fluctuates softly on the wall, a few delicate yellow flowers in a vase tremble slightly. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "heng_4_night_loop": Shot(
        "heng_4_night_loop",
        "heng_4_night",
        "A Chinese girl sits perfectly still in a white room reading at night, breathing softly, lips closed, eyes down. Snowflakes drift outside the window. The flame of a single oil lamp flickers, warm reflections dance over a white pottery vase, pale yellow chrysanthemums and the girl's face. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "daguan_loop": Shot(
        "daguan_loop",
        "daguan_night",
        "Hundreds of tiny glowing Chinese palace lanterns along a ceremonial terrace swing back and forth in the wind at night. Candle lights flicker, casting dancing light along the golden palace eaves and the marble arch. Thin incense mist drifts past the columns. Static camera, fixed viewpoint. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "qinfang_loop": Shot(
        "qinfang_loop",
        "qinfang_day",
        "Small pink flower petals float downstream on a tranquil stream. A few pale pink petals fall gently through the air like snow. Soft ripples spread over the glassy surface of the stream. Beautiful shimmering reflections of the old stone bridge in the water. Flowering branches rustle gently in the sunlight. Static camera, fixed viewpoint. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "qiushuang_loop": Shot(
        "qiushuang_loop",
        "qiushuang_day",
        "A strong autumn wind blows through an open study, lifting and billowing translucent curtains. Golden leaves on tall plane trees outside flutter. Loose edges of paper lift gently on the marble table. Static camera, fixed viewpoint. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "daoxiang_loop": Shot(
        "daoxiang_loop",
        "daoxiang_day",
        "Static tripod. Fixed camera. The foreground shallow brook is rippling, a small blue-green linen wine banner hanging from a slanting bamboo twig stirs gently among apricot flowers. Detailed live action natural light. No camera motion.",
    ),
    "ouxiang_loop": Shot(
        "ouxiang_loop",
        "ouxiang_night",
        "Autumn at a waterside theatre, moonlight, amber lanterns reflected on the pond. Gentle flowing ripples break the glowing reflection of the pavilion, lotus leaves and willow tips sway. Fixed camera. No snow. Photographic detail.",
    ),
    "luxue_loop": Shot(
        "luxue_loop",
        "luxue_night",
        "Heavy snow is falling. Hundreds of large individual white snowflakes swirl down in front of the camera and land on the dark cold pond. Snow settles on reeds. A warm stove fire flickers in the waterside pavilion. The reeds bend slightly in the wind. Static camera, fixed viewpoint. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "longcui_loop": Shot(
        "longcui_loop",
        "longcui_day",
        "Many small snowflakes drift down among dark pine trees and red plum blossoms. A branch of red blossoms trembles in the cold air. A slender wisp of white tea steam curls upward from an open monastery window against the grey tiles. Static camera, fixed viewpoint. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "nuanxiang_loop": Shot(
        "nuanxiang_loop",
        "nuanxiang_day",
        "The thin white gauze curtain on the right sways back and forth in a gust of wind. The water sparkles in the sunshine with waves and ripples. Tall grass sways in the wind outside the open window. Reflected light shifts over an unfinished silk painting and a rack of brushes. Static camera, fixed viewpoint. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "fengjie_loop": Shot(
        "fengjie_loop",
        "fengjie_day",
        "A twisting white plume of incense smoke rises and swirls in the air from a bronze crane incense burner, drifting in front of the red columns of the house. Heavy embroidered silk curtains billow and flutter in the breeze. Static camera, fixed viewpoint. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "taixu_loop": Shot(
        "taixu_loop",
        "taixu_day",
        "Great clouds of pale mist billow between the pillars of a monumental carved marble arch on a mountain pass. Dense flowing clouds roll across the base of the arch and the steps. A palace emerges through the moving mist. Static camera, fixed viewpoint. Fine natural texture, realistic motion and lighting, quiet poetic atmosphere, 35mm film. Detailed live-action footage filmed in a Chinese garden.",
    ),
    "ziling_loop": Shot(
        "ziling_loop",
        "ziling_day",
        "Static tripod. Fixed camera. Ripples flow over a tranquil green pond. Slender willow boughs trail on water, water caltrop leaves drift very gently. Empty Chinese waterside pavilion. Detailed live action natural light. No camera motion.",
    ),
}
