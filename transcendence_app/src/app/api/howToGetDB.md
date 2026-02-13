It's two way of accessing DB from front end : 
    
    on server side : 

  const recipe = await prisma.recipe.findMany({
    orderBy: { createdAt: "desc" },
  });
    return an object ready to be use. 
 

    on client side : 

