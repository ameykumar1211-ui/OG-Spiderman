"""Build texture variants from the CC0 Poly Haven tonemapped equirectangular sky.
Usage: python tools/sky.py path/to/kloppenheim_06_puresky.jpg
Requires Pillow and astc-encoder-py.
"""
from PIL import Image
from astc_encoder import ASTCConfig, ASTCContext, ASTCImage, ASTCSwizzle, ASTCType, ASTCProfile
import sys
from pathlib import Path

sky = Image.open(sys.argv[1]).convert("RGB")
p = Path(__file__).parent.parent / "public"
sky = sky.resize((4096,2048), Image.Resampling.LANCZOS)
sky.save(p/"sky.jpg", quality=94, optimize=True)
sky = sky.resize((2048,1024), Image.Resampling.LANCZOS)
sky.save(p/"sky-mobile.jpg",quality=90,optimize=True)
ctx = ASTCContext(ASTCConfig(ASTCProfile.LDR, 6, 6, quality=35), threads=2)
pixels = sky.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert("RGBA").tobytes()
tex = ASTCImage(ASTCType.U8, sky.width, sky.height, data=pixels)
(p/"sky-6x6.astc").write_bytes(ctx.compress(tex, ASTCSwizzle.from_str("rgba")))
