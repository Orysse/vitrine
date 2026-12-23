# The convection in the experience room

`public/convection.webm` is the temperature field of a Rayleigh-Bénard convection computed with
[TRUST](https://cea-trust-platform.github.io/) 1.9.9, the CEA's open-source thermohydraulics platform
(BSD 3-Clause). The site only colours it: `src/scripts/fluid.ts` maps temperature to five flat colours.

The case is `convection.data`: a closed box, 1 wide and 2 high, heated from below and cooled from
above, starting at rest at the mean temperature with a perturbation of about 1 %. Boussinesq
approximation, Ra = 10⁹, Pr = 0.71, 480 × 960 cells, VDF discretisation, QUICK convection,
third-order Runge-Kutta, pressure solved by PETSc's Cholesky. `part.data` holds the mesh and cuts it
in six. The 45 time units took 3 h 07 on six cores.

It is a picture, not a validated study: no grid convergence was checked. Over the second half of the
run the Nusselt number is 46.6 at the hot plate and 44.2 at the cold one, and the temperature stays
between those of the plates.

## Doing it again

In a working directory `/w` holding `build.sh` and `src/trust-code-v1.9.9` (the v1.9.9 archive of
trust-code, with the v1.9.9 archive of externalpackages unpacked in it as `externalpackages`):

```sh
podman build -t trust-deps -f Containerfile .
podman run --rm --userns=keep-id -e HOME=/w -e USER=me -v "$PWD:/w" trust-deps /w/build.sh
# then, in a container started the same way with --shm-size=1g -e OMPI_MCA_plm=isolated,
# from a directory holding part.data and convection.data:
source /w/src/trust-code-v1.9.9/env_TRUST.sh && export OMP_NUM_THREADS=1
mpirun -np 1 $exec_opt part && mpirun --bind-to none -np 6 $exec_opt convection 6
# and outside of it:
node film.mjs convection.lata 480 960 | ffmpeg -f rawvideo -pix_fmt gray -s 480x960 -r 30 -i - -vf gblur=1.5 \
  -c:v libvpx-vp9 -crf 16 -b:v 0 -pix_fmt yuv420p convection.webm
```

`film.mjs` also prints the Nusselt number at both plates. With this build, TRUST's reference case
`VAHL_DAVIS` gives its published velocity, temperature and pressure fields exactly.
