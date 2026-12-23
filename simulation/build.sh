#!/bin/bash
set -x
cd /w/src/trust-code-v1.9.9
export TRUST_NB_PHYSICAL_CORES=8
./configure -force_even_unsupported -without-conda -disable-tools -force_provided_openmpi -disable-ccache \
  -disable-petsc-optionals -disable-hwloc -disable-gnuplot -disable-valgrind -disable-pdi -without-visit \
  -disable-gmsh -disable-plot2d -without-pdflatex -without-doc -disable-jupyter -disable-checks \
  -disable-check_sources -disable-trustify -disable-gtest -disable-mpi4py < /dev/null || exit 2
source ./env_TRUST.sh
make optim || exit 3
echo BUILD_OK $exec
