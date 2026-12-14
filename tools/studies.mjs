import sharp from "sharp";
for (const key of ["xiao", "yi", "heng"])
  await sharp("originals/studies/" + key + ".png")
    .webp({ quality: 92 })
    .toFile("public/" + key + "-study.webp");
